import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "../config/prisma.js";

// Initialize S3 Client for Cloudflare R2
const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const NODE_WITH_FILES_INCLUDE = {
  branch: true,
  files: {
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { chunks: true },
      },
    },
  },
};

function formatFileRecord(file) {
  const { _count, ...rest } = file;
  return {
    ...rest,
    chunkCount: _count?.chunks ?? 0,
  };
}

function formatNodeResponse(node) {
  const { branch, files = [], ...rest } = node;
  return {
    branch,
    node: {
      ...rest,
      files: files.map(formatFileRecord),
    },
  };
}

function buildNodeSummary(nodeContent, fileTexts) {
  const parts = [];
  if (typeof nodeContent === "string" && nodeContent.trim()) {
    parts.push(nodeContent.replace(/\r\n/g, "\n").trim());
  }
  for (const text of fileTexts) {
    if (typeof text === "string" && text.trim()) {
      parts.push(text.replace(/\r\n/g, "\n").trim());
    }
  }
  return parts.length > 0 ? parts.join("\n\n") : null;
}

async function computeNodeSummary(nodeId, nodeContent) {
  const processedFiles = await prisma.file.findMany({
    where: { nodeId, status: "PROCESSED" },
    orderBy: { createdAt: "asc" },
    include: {
      chunks: {
        orderBy: { chunkIndex: "asc" },
        select: { content: true },
      },
    },
  });

  const fileTexts = processedFiles.map((file) =>
    file.chunks.map((chunk) => chunk.content).join(""),
  );

  return buildNodeSummary(nodeContent, fileTexts);
}

// Helper function to find the node that the user is authorized to access
async function findAuthorizedNode(nodeId, clerkUserId) {
  if (!clerkUserId) {
    return { error: { status: 401, message: "Authentication required." } };
  }

  const dbUser = await prisma.user.findUnique({
    where: { clerkId: clerkUserId },
  });

  if (!dbUser) {
    return {
      error: { status: 404, message: "User not found. Call /sync first." },
    };
  }

  const node = await prisma.node.findFirst({
    where: { id: nodeId, branch: { userId: dbUser.id } },
    include: NODE_WITH_FILES_INCLUDE,
  });

  if (!node) {
    return { error: { status: 404, message: "Node not found." } };
  }

  return { node };
}

function triggerNodeFileProcessing(nodeId) {
  const processorUrl = process.env.FILE_PROCESSOR_URL;
  if (!processorUrl) {
    return;
  }

  const targetUrl = `${processorUrl.replace(/\/$/, "")}/nodes/${nodeId}/process`;
  fetch(targetUrl, {
    method: "POST",
  }).catch((error) => {
    const detail = error?.cause?.message || error?.message || String(error);
    console.warn(`Background file processor trigger failed (${targetUrl}): ${detail}`);
  });
}

//funtion objective:
// 1. gets authorized nodes
// 2. if any file status is found PENDING then trigger services

async function getNode(req, res) {
  const { nodeId } = req.params;

  try {
    const { node, error } = await findAuthorizedNode(nodeId, req.clerkUserId);
    if (error) {
      return res.status(error.status).json({ error: error.message });
    }

    if (node.files.some((file) => file.status === "PENDING")) {
      triggerNodeFileProcessing(nodeId);
    }

    let responseNode = node;
    if (
      !node.summary &&
      (node.content?.trim() ||
        node.files.some((file) => file.status === "PROCESSED"))
    ) {
      const summary = await computeNodeSummary(nodeId, node.content);
      if (summary) {
        responseNode = await prisma.node.update({
          where: { id: nodeId },
          data: { summary },
          include: NODE_WITH_FILES_INCLUDE,
        });
      }
    }

    return res.status(200).json(formatNodeResponse(responseNode));
  } catch (error) {
    console.error("Error fetching node:", error);
    return res.status(500).json({ error: "Failed to fetch node." });
  }
}

// function objective:
// 1. check the type
// 2. upload file to R2
// 3. save file to database
// 4. trigger services

async function uploadFile(req, res) {
  const { nodeId } = req.params;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "No file uploaded." });
  }

  if (file.mimetype !== "application/pdf") {
    return res
      .status(400)
      .json({ error: "Only PDF files are supported in Phase 1." });
  }

  if (!process.env.R2_PUBLIC_URL || !process.env.R2_BUCKET_NAME) {
    return res
      .status(500)
      .json({ error: "Cloud storage configuration is incomplete." });
  }

  try {
    const { error } = await findAuthorizedNode(nodeId, req.clerkUserId);
    if (error) {
      return res.status(error.status).json({ error: error.message });
    }

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const fileName = `${nodeId}-${uniqueSuffix}-${file.originalname}`;
    const bucketName = process.env.R2_BUCKET_NAME;

    const uploadCommand = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    const cloudResponse = await s3.send(uploadCommand);

    if (cloudResponse.$metadata.httpStatusCode !== 200) {
      console.error("R2 Upload Failed:", cloudResponse);
      return res
        .status(500)
        .json({ error: "Failed to upload file to cloud storage." });
    }

    const publicBaseUrl = process.env.R2_PUBLIC_URL.replace(/\/$/, "");
    const cloudUrl = `${publicBaseUrl}/${encodeURIComponent(fileName)}`;

    const fileRecord = await prisma.file.create({
      data: {
        nodeId,
        filename: file.originalname,
        cloudUrl,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        status: "PENDING",
      },
    });

    triggerNodeFileProcessing(nodeId);

    return res.status(201).json({
      message: "File uploaded successfully to R2 and registered in DB.",
      file: { ...fileRecord, chunkCount: 0 },
    });
  } catch (error) {
    console.error("R2 upload or database error:", error);
    return res
      .status(500)
      .json({ error: "Failed to upload file to cloud storage." });
  }
}

// function objective:
// updates node title, description, window text, and normalized raw summary
async function saveNodeData(req, res) {
  const { nodeId } = req.params;
  const { title, description, isCompleted } = req.body ?? {};
  const rawContent =
    req.body?.content !== undefined ? req.body.content : req.body?.text;

  try {
    const { node: existingNode, error } = await findAuthorizedNode(
      nodeId,
      req.clerkUserId,
    );
    if (error) {
      return res.status(error.status).json({ error: error.message });
    }

    const updateData = {};

    const nextContent =
      rawContent !== undefined
        ? rawContent === null
          ? null
          : String(rawContent)
        : existingNode.content;

    if (rawContent !== undefined) {
      updateData.content = nextContent;
    }

    if (typeof title === "string" && title.trim()) {
      updateData.title = title.trim();
    }

    if (description !== undefined) {
      updateData.description =
        description === null || description === "" ? null : String(description);
    }

    if (typeof isCompleted === "boolean") {
      updateData.isCompleted = isCompleted;
      updateData.completedAt = isCompleted
        ? existingNode.completedAt || new Date()
        : null;
    }

    updateData.summary = await computeNodeSummary(nodeId, nextContent);

    const updatedNode = await prisma.node.update({
      where: { id: nodeId },
      data: updateData,
      include: NODE_WITH_FILES_INCLUDE,
    });

    const formatted = formatNodeResponse(updatedNode);
    return res.status(200).json({
      message: "Node data saved successfully.",
      ...formatted,
    });
  } catch (error) {
    console.error("Error saving node data:", error);
    return res.status(500).json({ error: "Failed to save node data." });
  }
}

export { getNode, saveNodeData, uploadFile };
