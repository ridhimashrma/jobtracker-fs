require("dotenv").config();
const mongoose = require("mongoose");
const Job = require("../models/Job");
const Application = require("../models/Application");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const legacy = await mongoose.connection.db.collection("jobs").find({}).toArray();

  let migrated = 0;
  for (const old of legacy) {
    if (!old.user || !old.company || !old.position) continue;

    const key = {
      company: old.company,
      position: old.position,
      link: old.link || ""
    };

    let job = await Job.findOne(key);
    if (!job) {
      job = await Job.create({
        ...key,
        location: old.location || "",
        jobDescription: old.jobDescription || "",
        isActive: true
      });
    }

    await Application.updateOne(
      { job: job._id, user: old.user },
      {
        $setOnInsert: {
          status: old.status || "Applied",
          notes: old.notes || "",
          appliedAt: old.appliedDate || old.createdAt || new Date()
        }
      },
      { upsert: true }
    );
    migrated++;
  }

  console.log(`Legacy records migrated: ${migrated}`);
  await mongoose.disconnect();
}

main().catch(err => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
