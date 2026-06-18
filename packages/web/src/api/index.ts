import { Hono } from "hono";
import { cors } from "hono/cors";
import { createAgentUIStreamResponse } from "ai";
import { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { agent } from "./agent";
import { s3 } from "./lib/s3";
import { db } from "./database";
import * as schema from "./database/schema";
import { eq } from "drizzle-orm";

const app = new Hono()
  .basePath("api")
  .use(cors({ origin: "*" }))

  // Health
  .get("/health", (c) => c.json({ status: "ok" }, 200))

  // ─── AI Agent (streaming) ───────────────────────────────────────────────────
  .post("/agent/messages", async (c) => {
    const { messages } = await c.req.json();
    return createAgentUIStreamResponse({ agent, uiMessages: messages });
  })

  // ─── File Upload (presign) ──────────────────────────────────────────────────
  .post("/upload/presign", async (c) => {
    const { filename, contentType } = await c.req.json();
    const key = `uploads/${Date.now()}-${filename}`;

    if (!process.env.S3_BUCKET) {
      // Return a mock response if S3 not configured
      return c.json({ url: "", key }, 200);
    }

    const url = await getSignedUrl(
      s3,
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 600 }
    );

    return c.json({ url, key }, 200);
  })

  // Get signed GET URL for a key
  .post("/upload/url", async (c) => {
    const { key } = await c.req.json();

    if (!process.env.S3_BUCKET) {
      return c.json({ url: "" }, 200);
    }

    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
      }),
      { expiresIn: 3600 }
    );

    return c.json({ url }, 200);
  })

  // ─── Admin Documents ────────────────────────────────────────────────────────
  .get("/admin/documents", async (c) => {
    const docs = await db
      .select()
      .from(schema.documents)
      .orderBy(schema.documents.uploadedAt);
    return c.json({ documents: docs }, 200);
  })

  .post("/admin/documents", async (c) => {
    const { name, description, fileKey, fileType, fileSize } = await c.req.json();
    const id = crypto.randomUUID();
    const [doc] = await db
      .insert(schema.documents)
      .values({ id, name, description, fileKey, fileType, fileSize })
      .returning();
    return c.json({ document: doc }, 201);
  })

  .delete("/admin/documents/:id", async (c) => {
    const { id } = c.req.param();
    const [doc] = await db
      .select()
      .from(schema.documents)
      .where(eq(schema.documents.id, id));

    if (!doc) return c.json({ error: "Not found" }, 404);

    // Delete from S3 if configured
    if (process.env.S3_BUCKET) {
      try {
        await s3.send(
          new DeleteObjectCommand({
            Bucket: process.env.S3_BUCKET,
            Key: doc.fileKey,
          })
        );
      } catch (e) {
        // ignore
      }
    }

    await db.delete(schema.documents).where(eq(schema.documents.id, id));
    return c.json({ success: true }, 200);
  })

  // ─── Admin presign for documents ─────────────────────────────────────────
  .post("/admin/upload/presign", async (c) => {
    const { filename, contentType } = await c.req.json();
    const key = `documents/${Date.now()}-${filename}`;

    if (!process.env.S3_BUCKET) {
      return c.json({ url: "", key }, 200);
    }

    const url = await getSignedUrl(
      s3,
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 600 }
    );

    return c.json({ url, key }, 200);
  });

export type AppType = typeof app;
export default app;
