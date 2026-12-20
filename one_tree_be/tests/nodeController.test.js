import test from "node:test";
import assert from "node:assert/strict";
import { S3Client } from "@aws-sdk/client-s3";
import { prisma } from "../src/config/prisma.js";
import {
  getNode,
  uploadFile,
  saveNodeData,
} from "../src/controllers/nodeController.js";

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function patchMethod(target, key, replacement) {
  const original = target[key];
  target[key] = replacement;
  return () => {
    target[key] = original;
  };
}

test("getNode returns node with files and triggers worker when PENDING files exist", async () => {
  const originalFetch = globalThis.fetch;
  const originalProcessorUrl = process.env.FILE_PROCESSOR_URL;
  const fetchCalls = [];

  process.env.FILE_PROCESSOR_URL = "http://localhost:8000";
  globalThis.fetch = async (url, options) => {
    fetchCalls.push({ url, options });
    return { ok: true, status: 202 };
  };

  const restores = [
    patchMethod(prisma.user, "findUnique", async () => ({
      id: "user-1",
      clerkId: "clerk-1",
    })),
    patchMethod(prisma.node, "findFirst", async () => ({
      id: "node-1",
      branchId: "branch-1",
      title: "Node Title",
      content: "Saved content",
      summary: "Saved content",
      isCompleted: false,
      branch: { id: "branch-1", title: "ML" },
      files: [
        {
          id: "file-1",
          nodeId: "node-1",
          filename: "notes.pdf",
          cloudUrl: "https://cdn.example.com/notes.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          status: "PENDING",
          _count: { chunks: 0 },
        },
      ],
    })),
  ];

  try {
    const req = { params: { nodeId: "node-1" }, clerkUserId: "clerk-1" };
    const res = createMockRes();

    await getNode(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.node.id, "node-1");
    assert.equal(res.body.node.files.length, 1);
    assert.equal(res.body.node.files[0].status, "PENDING");
    assert.equal(res.body.node.files[0].chunkCount, 0);
    assert.equal(fetchCalls.length, 1);
    assert.equal(
      fetchCalls[0].url,
      "http://localhost:8000/nodes/node-1/process",
    );
    assert.equal(fetchCalls[0].options.method, "POST");
  } finally {
    restores.forEach((restore) => restore());
    globalThis.fetch = originalFetch;
    process.env.FILE_PROCESSOR_URL = originalProcessorUrl;
  }
});

test("uploadFile uploads PDF to R2, saves PENDING file, and triggers background worker", async () => {
  const originalFetch = globalThis.fetch;
  const originalProcessorUrl = process.env.FILE_PROCESSOR_URL;
  const originalPublicUrl = process.env.R2_PUBLIC_URL;
  const fetchCalls = [];

  process.env.FILE_PROCESSOR_URL = "http://localhost:8000";
  process.env.R2_PUBLIC_URL = "https://cdn.example.com";
  globalThis.fetch = async (url, options) => {
    fetchCalls.push({ url, options });
    return { ok: true, status: 202 };
  };

  const restores = [
    patchMethod(prisma.user, "findUnique", async () => ({
      id: "user-1",
      clerkId: "clerk-1",
    })),
    patchMethod(prisma.node, "findFirst", async () => ({
      id: "node-1",
      branch: { id: "branch-1" },
      files: [],
    })),
    patchMethod(S3Client.prototype, "send", async () => ({
      $metadata: { httpStatusCode: 200 },
    })),
    patchMethod(prisma.file, "create", async ({ data }) => ({
      id: "file-created",
      ...data,
    })),
  ];

  try {
    const req = {
      params: { nodeId: "node-1" },
      clerkUserId: "clerk-1",
      file: {
        originalname: "slides.pdf",
        mimetype: "application/pdf",
        size: 2048,
        buffer: Buffer.from("%PDF-1.4 mock"),
      },
    };
    const res = createMockRes();

    await uploadFile(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.file.status, "PENDING");
    assert.equal(res.body.file.filename, "slides.pdf");
    assert.equal(fetchCalls.length, 1);
    assert.equal(
      fetchCalls[0].url,
      "http://localhost:8000/nodes/node-1/process",
    );
  } finally {
    restores.forEach((restore) => restore());
    globalThis.fetch = originalFetch;
    process.env.FILE_PROCESSOR_URL = originalProcessorUrl;
    process.env.R2_PUBLIC_URL = originalPublicUrl;
  }
});

test("saveNodeData updates node content, summary, and completion state in DB", async () => {
  let capturedUpdateArgs = null;

  const restores = [
    patchMethod(prisma.user, "findUnique", async () => ({
      id: "user-1",
      clerkId: "clerk-1",
    })),
    patchMethod(prisma.node, "findFirst", async () => ({
      id: "node-1",
      content: "Old notes",
      completedAt: null,
      branch: { id: "branch-1" },
      files: [],
    })),
    patchMethod(prisma.file, "findMany", async () => [
      {
        id: "file-1",
        chunks: [{ content: "Chunk A " }, { content: "Chunk B" }],
      },
    ]),
    patchMethod(prisma.node, "update", async (args) => {
      capturedUpdateArgs = args;
      return {
        id: "node-1",
        title: "Node Title",
        content: args.data.content,
        summary: args.data.summary,
        isCompleted: args.data.isCompleted,
        completedAt: args.data.completedAt,
        branch: { id: "branch-1", title: "ML" },
        files: [],
      };
    }),
  ];

  try {
    const req = {
      params: { nodeId: "node-1" },
      clerkUserId: "clerk-1",
      body: {
        content: "Updated markdown notes",
        isCompleted: true,
      },
    };
    const res = createMockRes();

    await saveNodeData(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(capturedUpdateArgs.where.id, "node-1");
    assert.equal(capturedUpdateArgs.data.content, "Updated markdown notes");
    assert.equal(
      capturedUpdateArgs.data.summary,
      "Updated markdown notes\n\nChunk A Chunk B",
    );
    assert.equal(capturedUpdateArgs.data.isCompleted, true);
    assert.ok(capturedUpdateArgs.data.completedAt instanceof Date);
    assert.equal(res.body.node.content, "Updated markdown notes");
    assert.equal(res.body.node.summary, "Updated markdown notes\n\nChunk A Chunk B");
  } finally {
    restores.forEach((restore) => restore());
  }
});
