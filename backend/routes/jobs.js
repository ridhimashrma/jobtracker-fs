const router = require("express").Router();
const Job = require("../models/Job");
const Application = require("../models/Application");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const jobs = await Job.find({ isActive: true }).sort({ createdAt: -1 }).lean();
    const applications = await Application.find({ user: req.userId }).select("job status").lean();
    const applied = new Map(applications.map(a => [String(a.job), a]));

    res.json(jobs.map(job => ({
      ...job,
      application: applied.get(String(job._id)) || null
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/admin/all", admin, async (req, res) => {
  try {
    const jobs = await Job.find().sort({ createdAt: -1 }).lean();
    const counts = await Application.aggregate([
      { $group: { _id: "$job", count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map(x => [String(x._id), x.count]));
    res.json(jobs.map(j => ({ ...j, applicationCount: countMap.get(String(j._id)) || 0 })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/", admin, async (req, res) => {
  try {
    const job = await Job.create({ ...req.body, createdBy: req.userId });
    res.status(201).json(job);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).lean();
    if (!job) return res.status(404).json({ message: "Job not found" });
    const application = await Application.findOne({ job: job._id, user: req.userId }).lean();
    res.json({ ...job, application });
  } catch {
    res.status(400).json({ message: "Invalid job id" });
  }
});

router.put("/:id", admin, async (req, res) => {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json(job);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete("/:id", admin, async (req, res) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    await Application.deleteMany({ job: req.params.id });
    res.json({ message: "Job deleted" });
  } catch {
    res.status(400).json({ message: "Invalid job id" });
  }
});

module.exports = router;
