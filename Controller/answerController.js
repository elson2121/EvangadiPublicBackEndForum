// 👇 CHANGE 1: Import the new PostgreSQL connection variable name
const db = require("../db/dbconfig");
const asyncHandler = require("express-async-handler");
const { StatusCodes } = require("http-status-codes");

// post answer
const postAnswer = asyncHandler(async (req, res) => {
  const { userid, answer } = req.body;
  const { questionid } = req.params; // <-- take from URL

  if (!answer || !questionid || !userid) {
    res.status(StatusCodes.BAD_REQUEST);
    throw new Error("Question ID, user ID, and answer text are required.");
  }

  // Check if question exists
  // 👇 CHANGE 2 & 3: Use db.query(), remove array destructuring, use $1 placeholder
  const questionResult = await db.query(
    "SELECT questionid FROM questions WHERE questionid = $1",
    [questionid]
  );
  const questionRows = questionResult.rows; // PostgreSQL results are in .rows

  if (questionRows.length === 0) {
    res.status(StatusCodes.NOT_FOUND);
    throw new Error("Question not found with the provided ID.");
  }

  try {
    // SQL query to insert the new answer
    // 👇 CHANGE 4: Use indexed placeholders ($1, $2, $3)
    const insertQuery = `
      INSERT INTO answers (userid, questionid, answer) 
      VALUES ($1, $2, $3) 
      RETURNING answerid`; // IMPORTANT: PostgreSQL uses RETURNING to get the new ID

    // 👇 CHANGE 5: Use db.query() and remove array destructuring
    const result = await db.query(insertQuery, [
      userid,
      questionid,
      answer,
    ]);

    // PostgreSQL insert ID is in result.rows[0].answerid (due to RETURNING)
    if (result.rowCount === 1) {
      const newAnswerId = result.rows[0].answerid;

      res.status(StatusCodes.CREATED).json({
        message: "Answer submitted successfully",
        answer: {
          answer_id: newAnswerId, // Use the ID returned by RETURNING
          userid,
          questionid,
          answer,
        },
      });
    } else {
      res.status(StatusCodes.INTERNAL_SERVER_ERROR);
      throw new Error("Failed to save the answer in the database.");
    }
  } catch (error) {
    console.error("Database error while posting answer:", error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR);
    throw new Error("Server error while saving answer.");
  }
});

// Get Answer
const getanswer = async (req, res) => {
  // Use StatusCodes for consistency
  const questionid = req.query.questionid;

  if (!questionid) {
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json({ msg: "A questionid parameter is required." });
  }

  try {
    // 👇 CHANGE 6: Use $1 placeholder
    const readAnswers = `
      SELECT 
        answers.*, 
        Users.username 
      FROM answers 
      LEFT JOIN Users ON answers.userid = Users.userid 
      WHERE answers.questionid = $1`;

    // 👇 CHANGE 7: Use db.query() and get rows from .rows
    const result = await db.query(readAnswers, [questionid]);
    const answers = result.rows;

    if (answers.length === 0) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ msg: "No answers found for this question" });
    }

    return res.status(StatusCodes.OK).json({ answers });
  } catch (error) {
    console.error("Error fetching answers:", error.stack);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ msg: "Something went wrong, try again later!" });
  }
};

module.exports = { postAnswer, getanswer };