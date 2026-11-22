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

export async function uploadFile(req, res) {
  console.log("Received file upload request:", {
    nodeId: req.params.nodeId,
    filename: req.file?.originalname,
    size: req.file?.size,
    contentType: req.file?.mimetype,
  });
  const { nodeId } = req.params;
  const file = req.file;

  if (!file) {
    return res.status(400).json({ error: "No file uploaded." });
  }

  if (file.mimetype !== "application/pdf") {
    return res.status(400).json({ error: "Only PDF files are supported in Phase 1." });
  }

  try {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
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
      return res.status(500).json({ error: "Failed to upload file to cloud storage." });
    }
    else{
        console.log("R2 upload successful:", {
          key: fileName,
          statusCode: cloudResponse.$metadata.httpStatusCode,
        });
    }

    const cloudUrl = `${process.env.R2_PUBLIC_URL}/${fileName}`;
    console.log("File uploaded to R2 successfully. Cloud URL:", cloudUrl);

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

    console.log("File record created:", {
      fileId: fileRecord.id,
      nodeId,
      status: fileRecord.status,
      cloudUrl,
    });

    // in this vesion, send all the files that are under pending status to fast api for processing, and then update the status to processed or failed based on the response from fastapi
    const pendingFiles = await prisma.file.findMany({
      where :{ status: "PENDING" }
    })


    return res.status(201).json({
      message: "File uploaded successfully to R2 and registered in DB.",
      file: fileRecord,
    });

  } catch (error) {
    console.error("R2 upload or database error:", error);
    return res.status(500).json({ error: "Failed to upload file to cloud storage." });
  }
}