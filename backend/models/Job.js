const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true },
  position: { type: String, required: true, trim: true },
  location: { type: String, trim: true },
  jobType: { type: String, enum: ["Full-time", "Part-time", "Internship", "Contract", "Remote"], default: "Full-time" },
  jobDescription: { type: String, trim: true },
  requirements: { type: String, trim: true },
  skills: { type: String, trim: true },
  link: { type: String, trim: true },
  deadline: { type: Date },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

module.exports = mongoose.model("Job", jobSchema);
