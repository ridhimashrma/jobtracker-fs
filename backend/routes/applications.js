const router = require("express").Router();
const Application = require("../models/Application");
const Job = require("../models/Job");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

router.use(auth);

router.get("/mine", async (req, res) => {
  try {
    const applications = await Application.find({ user: req.userId })
      .populate("job")
      .sort({ appliedAt: -1 });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { jobId, coverNote } = req.body;
    if (!jobId) return res.status(400).json({ message: "Job is required" });

    const job = await Job.findOne({ _id: jobId, isActive: true });
    if (!job) return res.status(404).json({ message: "Job is no longer available" });

    if (job.deadline && new Date(job.deadline) < new Date()) {
      return res.status(400).json({ message: "The application deadline has passed" });
    }

    const existing = await Application.findOne({ job: jobId, user: req.userId });
    if (existing) return res.status(409).json({ message: "You have already applied for this job" });

    const application = await Application.create({
      job: jobId,
      user: req.userId,
      coverNote
    });
    const populated = await application.populate("job");
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ message: err.code === 11000 ? "You have already applied for this job" : err.message });
  }
});

router.get("/admin/all", admin, async (req, res) => {
  try {
    const applications = await Application.find()
      .populate("job", "company position location")
      .populate("user", "name email")
      .sort({ appliedAt: -1 });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch("/:id/status", admin, async (req, res) => {
  try {
    const allowed = ["Applied", "Screening", "Interview", "Offer", "Rejected"];
    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({ message: "Invalid application status" });
    }

    const application = await Application.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    ).populate("job", "company position location").populate("user", "name email");

    if (!application) return res.status(404).json({ message: "Application not found" });
    res.json(application);
  } catch {
    res.status(400).json({ message: "Invalid application id" });
  }
});

module.exports = router;
