import { Router, type IRouter } from "express";
import { db, signsTable } from "@workspace/db";
import {
  ListSignsQueryParams,
  TranslateToSignsBody,
  GetSignParams,
  GetSignQueryParams,
} from "@workspace/api-zod";
import { eq, and, ilike, sql } from "drizzle-orm";

const router: IRouter = Router();

// ASL Signbank base URL for sign illustrations
const SIGNBANK_BASE = "https://www.signingsavvy.com/images/words";

function getSignbankUrl(word: string): string {
  const encoded = encodeURIComponent(word.toLowerCase().replace(/\s+/g, "_"));
  return `${SIGNBANK_BASE}/${encoded}/1.jpg`;
}

// Fingerspelling letter images from a reliable public source
const FINGER_SPELL_BASE = "https://www.signasl.org/pics";
function fingerspellLetter(letter: string): string {
  return `${FINGER_SPELL_BASE}/${letter.toUpperCase()}.png`;
}

router.get("/signs", async (req, res) => {
  const query = ListSignsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { language, search, limit = 50, offset = 0 } = query.data;

  const conditions = [];
  if (language) conditions.push(eq(signsTable.language, language));
  if (search) conditions.push(ilike(signsTable.word, `%${search}%`));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [signs, countResult] = await Promise.all([
    db
      .select()
      .from(signsTable)
      .where(whereClause)
      .limit(limit)
      .offset(offset)
      .orderBy(signsTable.word),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(signsTable)
      .where(whereClause),
  ]);

  res.json({
    signs: signs.map((s) => ({
      word: s.word,
      language: s.language,
      imageUrl: s.imageUrl,
      hasSign: s.hasSign,
      isFingerspelled: s.isFingerspelled,
      isNaslEarlyAccess: s.isNaslEarlyAccess,
      contributor: s.contributor,
    })),
    total: countResult[0]?.count ?? 0,
  });
});

router.post("/signs/translate", async (req, res) => {
  const body = TranslateToSignsBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { text, language } = body.data;

  // Tokenize by words, strip punctuation
  const words = text
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z''-]/g, "").toLowerCase())
    .filter(Boolean);

  const tokens = await Promise.all(
    words.map(async (word) => {
      const sign = await db
        .select()
        .from(signsTable)
        .where(and(eq(signsTable.word, word), eq(signsTable.language, language)))
        .limit(1);

      if (sign.length > 0) {
        return {
          word,
          hasSign: sign[0].hasSign,
          imageUrl: sign[0].imageUrl,
          isFingerspelled: sign[0].isFingerspelled,
          isNaslEarlyAccess: sign[0].isNaslEarlyAccess,
          contributor: sign[0].contributor,
        };
      }

      // Fall back to ASL if NASL not found
      if (language === "NASL") {
        const aslSign = await db
          .select()
          .from(signsTable)
          .where(and(eq(signsTable.word, word), eq(signsTable.language, "ASL")))
          .limit(1);
        if (aslSign.length > 0) {
          return {
            word,
            hasSign: aslSign[0].hasSign,
            imageUrl: aslSign[0].imageUrl,
            isFingerspelled: aslSign[0].isFingerspelled,
            isNaslEarlyAccess: false,
            contributor: null,
          };
        }
      }

      // No sign found — return fingerspelling
      return {
        word,
        hasSign: false,
        imageUrl: null,
        isFingerspelled: true,
        isNaslEarlyAccess: false,
        contributor: null,
      };
    })
  );

  res.json({ originalText: text, tokens });
});

router.get("/signs/:word", async (req, res) => {
  const params = GetSignParams.safeParse(req.params);
  const queryParams = GetSignQueryParams.safeParse(req.query);

  if (!params.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }

  const word = params.data.word.toLowerCase();
  const language = queryParams.success ? queryParams.data.language ?? "ASL" : "ASL";

  const sign = await db
    .select()
    .from(signsTable)
    .where(and(eq(signsTable.word, word), eq(signsTable.language, language)))
    .limit(1);

  if (sign.length === 0) {
    const letters = word.split("").filter((c) => /[a-z]/i.test(c));
    res.status(404).json({
      word,
      fingerspelling: letters.map((l) => l.toUpperCase()),
      message: `No sign found for "${word}" in ${language}. Showing fingerspelling.`,
    });
    return;
  }

  const s = sign[0];
  res.json({
    word: s.word,
    language: s.language,
    imageUrl: s.imageUrl,
    hasSign: s.hasSign,
    isFingerspelled: s.isFingerspelled,
    isNaslEarlyAccess: s.isNaslEarlyAccess,
    contributor: s.contributor,
  });
});

export default router;
