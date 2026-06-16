import { Router, type IRouter } from "express";
import { db, sessionsTable, captionsTable, signsTable } from "@workspace/db";
import { CreateSessionBody, AddCaptionParams, AddCaptionBody } from "@workspace/api-zod";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.post("/sessions", async (req, res) => {
  const body = CreateSessionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { role, language, consentGiven } = body.data;

  if (!consentGiven) {
    res.status(400).json({ error: "Consent is required to create a session" });
    return;
  }

  const [session] = await db
    .insert(sessionsTable)
    .values({ role, language, consentGiven })
    .returning();

  res.status(201).json({
    id: session.id,
    role: session.role,
    language: session.language,
    consentGiven: session.consentGiven,
    createdAt: session.createdAt.toISOString(),
  });
});

router.post("/sessions/:id/captions", async (req, res) => {
  const params = AddCaptionParams.safeParse(req.params);
  const body = AddCaptionBody.safeParse(req.body);

  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const sessionId = params.data.id;
  const { text, confidence, hasNmmWarning = false } = body.data;

  // Verify session exists
  const session = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, sessionId))
    .limit(1);

  if (session.length === 0) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const [caption] = await db
    .insert(captionsTable)
    .values({ sessionId, text, confidence, hasNmmWarning })
    .returning();

  res.status(201).json({
    id: caption.id,
    sessionId: caption.sessionId,
    text: caption.text,
    confidence: caption.confidence,
    hasNmmWarning: caption.hasNmmWarning,
    createdAt: caption.createdAt.toISOString(),
  });
});

router.get("/stats", async (_req, res) => {
  const [sessionCount, captionCount, aslCount, naslCount] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(sessionsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(captionsTable),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(signsTable)
      .where(eq(signsTable.language, "ASL")),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(signsTable)
      .where(eq(signsTable.language, "NASL")),
  ]);

  res.json({
    totalSessions: sessionCount[0]?.count ?? 0,
    totalCaptions: captionCount[0]?.count ?? 0,
    aslSignsInLibrary: aslCount[0]?.count ?? 0,
    naslSignsInLibrary: naslCount[0]?.count ?? 0,
  });
});

export default router;
