const router = require("express").Router();
const OpenAI = require("openai");

const commonSkills = [
  "javascript", "typescript", "react", "node.js", "node", "express",
  "mongodb", "sql", "mysql", "postgresql", "java", "python", "c++",
  "spring boot", "rest api", "rest", "git", "github", "docker", "aws",
  "azure", "html", "css", "tailwind", "redux", "next.js", "machine learning",
  "data structures", "algorithms", "system design", "microservices",
  "testing", "jest", "postman"
];

function localAnalysis(jd, skills) {
  const text = jd.toLowerCase();
  const userSkills = skills.toLowerCase();

  const mentioned = commonSkills.filter(skill => text.includes(skill));
  const matched = mentioned.filter(skill => userSkills.includes(skill));
  const missing = mentioned.filter(skill => !userSkills.includes(skill));

  const score = mentioned.length
    ? Math.round((matched.length / mentioned.length) * 100)
    : 0;

  return {
    matchPercentage: score,
    matchedSkills: matched,
    missingSkills: missing,
    suggestions: missing.length
      ? missing.slice(0, 6).map(s => `Revise ${s} fundamentals and practice one project or coding problem using it.`)
      : [
          "Revise core DSA patterns.",
          "Practice explaining your projects and API design.",
          "Prepare SQL joins, indexes and transactions.",
          "Review OOP and common system design concepts."
        ]
  };
}

router.post("/", async (req, res) => {
  try {
    const { jobDescription, skills } = req.body;

    if (!jobDescription || !skills) {
      return res.status(400).json({ message: "Job description and skills are required" });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.json({
        source: "local",
        ...localAnalysis(jobDescription, skills)
      });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are a technical recruiter and interview preparation assistant.
Return JSON only with these keys:
matchPercentage (number 0-100),
matchedSkills (array of strings),
missingSkills (array of strings),
suggestions (array of strings).
Compare the candidate skills against explicit and strongly implied technical requirements.
Keep suggestions practical and specific.`
        },
        {
          role: "user",
          content: `JOB DESCRIPTION:
${jobDescription}

CANDIDATE SKILLS:
${skills}`
        }
      ]
    });

    const result = JSON.parse(completion.choices[0].message.content);
    res.json({ source: "openai", ...result });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: "AI analysis failed" });
  }
});

module.exports = router;
