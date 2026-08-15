const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: {
    type: String,
    enum: ["Applied", "Screening", "Interview", "Offer", "Rejected"],
    default: "Applied"
  },
  coverNote: { type: String, trim: true },
  notes: { type: String, trim: true },
  appliedAt: { type: Date, default: Date.now }
}, { timestamps: true });

applicationSchema.index({ job: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("Application", applicationSchema);
