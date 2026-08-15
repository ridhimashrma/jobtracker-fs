require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    await Application.deleteMany({});
    await Job.deleteMany({});
    await User.deleteMany({});

    const adminPassword = await bcrypt.hash(
      "Admin@123",
      10
    );

    const userPassword = await bcrypt.hash(
      "User@123",
      10
    );

    const admin = await User.create({
      name: "JobTracker Admin",
      email: "admin@jobtracker.com",
      password: adminPassword,
      role: "admin",
      isVerified: true
    });

    const users = await User.insertMany([
      {
        name: "Rahul Sharma",
        email: "rahul@example.com",
        password: userPassword,
        role: "user",
        isVerified: true
      },
      {
        name: "Priya Singh",
        email: "priya@example.com",
        password: userPassword,
        role: "user",
        isVerified: true
      },
      {
        name: "Arjun Mehta",
        email: "arjun@example.com",
        password: userPassword,
        role: "user",
        isVerified: true
      }
    ]);

    const jobs = await Job.insertMany([
      {
        company: "Google",
        position: "Software Engineering Intern",
        location: "Bangalore, India",
        jobType: "Internship",
        jobDescription:
          "Work with engineers to build scalable software systems and solve challenging technical problems.",
        requirements:
          "Strong programming fundamentals, problem solving and knowledge of data structures.",
        skills:
          "Java, C++, Python, Data Structures, Algorithms, Git",
        link: "https://careers.google.com/",
        deadline: new Date("2026-12-20"),
        isActive: true,
        createdBy: admin._id
      },

      {
        company: "Microsoft",
        position: "Software Engineer Intern",
        location: "Hyderabad, India",
        jobType: "Internship",
        jobDescription:
          "Join a software engineering team and contribute to production-quality applications.",
        requirements:
          "Knowledge of programming, OOP, databases and algorithms.",
        skills:
          "Java, C++, SQL, OOP, DSA, Git",
        link: "https://careers.microsoft.com/",
        deadline: new Date("2026-11-30"),
        isActive: true,
        createdBy: admin._id
      },

      {
        company: "Amazon",
        position: "SDE Intern",
        location: "Bangalore, India",
        jobType: "Internship",
        jobDescription:
          "Build and improve services used by millions of customers.",
        requirements:
          "Strong coding skills and understanding of data structures and algorithms.",
        skills:
          "Java, C++, JavaScript, DSA, SQL, AWS",
        link: "https://www.amazon.jobs/",
        deadline: new Date("2026-12-15"),
        isActive: true,
        createdBy: admin._id
      },

      {
        company: "Adobe",
        position: "Product Intern",
        location: "Noida, India",
        jobType: "Internship",
        jobDescription:
          "Work with product and engineering teams to improve digital experiences.",
        requirements:
          "Strong analytical skills, technical understanding and communication.",
        skills:
          "Java, JavaScript, SQL, React, Product Management",
        link: "https://careers.adobe.com/",
        deadline: new Date("2026-10-30"),
        isActive: true,
        createdBy: admin._id
      },

      {
        company: "Infosys",
        position: "Full Stack Developer",
        location: "Pune, India",
        jobType: "Full-time",
        jobDescription:
          "Develop and maintain enterprise web applications.",
        requirements:
          "Experience with frontend and backend development.",
        skills:
          "React, Node.js, Express.js, MongoDB, SQL, REST APIs",
        link: "https://www.infosys.com/careers/",
        deadline: new Date("2026-12-31"),
        isActive: true,
        createdBy: admin._id
      },

      {
        company: "TCS",
        position: "Graduate Software Engineer",
        location: "Chandigarh, India",
        jobType: "Full-time",
        jobDescription:
          "Develop software solutions and work with cross-functional engineering teams.",
        requirements:
          "Good programming and database fundamentals.",
        skills:
          "Java, SQL, OOP, DBMS, Git",
        link: "https://www.tcs.com/careers",
        deadline: new Date("2027-01-15"),
        isActive: true,
        createdBy: admin._id
      },

      {
        company: "Deloitte",
        position: "Technology Analyst",
        location: "Gurgaon, India",
        jobType: "Full-time",
        jobDescription:
          "Work on technology solutions for enterprise clients.",
        requirements:
          "Programming, databases and problem-solving skills.",
        skills:
          "Java, SQL, React, REST APIs, Git",
        link: "https://www.deloitte.com/careers",
        deadline: new Date("2027-01-10"),
        isActive: true,
        createdBy: admin._id
      },

      {
        company: "Accenture",
        position: "Application Developer",
        location: "Chandigarh, India",
        jobType: "Full-time",
        jobDescription:
          "Build and maintain modern enterprise applications.",
        requirements:
          "Knowledge of software development lifecycle and programming.",
        skills:
          "Java, Spring Boot, SQL, REST APIs, Git",
        link: "https://www.accenture.com/careers",
        deadline: new Date("2027-02-01"),
        isActive: true,
        createdBy: admin._id
      }
    ]);

    await Application.insertMany([
      {
        user: users[0]._id,
        job: jobs[0]._id,
        coverNote: "Very interested in this opportunity.",
        status: "Interview"
      },

      {
        user: users[0]._id,
        job: jobs[1]._id,
        coverNote: "I would love to contribute to the engineering team.",
        status: "Screening"
      },

      {
        user: users[1]._id,
        job: jobs[2]._id,
        coverNote: "Interested in the SDE internship position.",
        status: "Applied"
      },

      {
        user: users[1]._id,
        job: jobs[3]._id,
        coverNote: "My technical and product interests align with this role.",
        status: "Offer"
      },

      {
        user: users[2]._id,
        job: jobs[4]._id,
        coverNote: "I have experience with the MERN stack.",
        status: "Rejected"
      },

      {
        user: users[2]._id,
        job: jobs[5]._id,
        coverNote: "Looking forward to this opportunity.",
        status: "Applied"
      }
    ]);

    console.log("Seed completed successfully");

    console.log("\nADMIN");
    console.log("Email: admin@jobtracker.com");
    console.log("Password: Admin@123");

    console.log("\nUSERS");
    console.log("Password for all users: User@123");
    console.log("rahul@example.com");
    console.log("priya@example.com");
    console.log("arjun@example.com");

    await mongoose.disconnect();

  } catch (err) {
    console.error("Seed failed:", err);
    process.exit(1);
  }
}

seed();