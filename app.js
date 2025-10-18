const express = require("express");
const app = express();
const port = 5000;
const cors = require("cors");
const authMiddleware = require("./middleware/authMiddleware");
require("dotenv").config();

//👇 CHANGE 1: Import the new PostgreSQL connection file
const db = require("./db/dbconfig");

//import Routes middleware
const userRoutes = require("./Routes/userRoutes");
const questionRoutes = require("./Routes/questionRoute");
const answerRoutes = require("./Routes/answerRoutes");
// const askgpt = require("./Routes/questionRoute");

//middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// routes middle-ware
app.use("/api/user", userRoutes);
// The authMiddleware should be updated to use the PostgreSQL driver later.
app.use("/api/questions", authMiddleware, questionRoutes);
app.use("/api/answer", authMiddleware, answerRoutes);
// app.use("/api/chatgpt", askgpt);

// Simple route to test
app.get("/", (req, res) => {
  res.send(`<h1>Response is sent successfully</h1>`);
});

//connection test

const start = async () => {
  try {
    //👇 CHANGE 2: Use the PostgreSQL pool method to test the connection.
    // PostgreSQL uses client.query() or pool.query() and a simple SELECT query.
    const result = await db.query("SELECT 1+1 AS result");

    // Listen on port
    await app.listen(port);
    console.log("Database successfully established");
    console.log(`Server listening on port ${port}`); // Added a cleaner log
  } catch (err) {
    console.error("Database or server connection failed:", err.message); // Use console.error for errors
  }
};
start();