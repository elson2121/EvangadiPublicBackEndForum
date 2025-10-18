require("dotenv").config();
// 👇 CHANGE 1: Change import name to 'db'
const db = require("../db/dbconfig"); 
const { StatusCodes } = require("http-status-codes");
const { v4: uuidv4 } = require("uuid");
const crypto = require("crypto");
// const OpenAI = require("openai");

// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY,
// });

// post question
const askQuestion = async (req, res) => {
  const { title, description, tag } = req.body;
  // Assuming req.user is populated by your auth middleware
  const userid = req.user.userid; 
  
  const generateQuestionId = () => {
    // Note: uuidv4 alone generates a UUID, the crypto/randomBytes part might be redundant
    // but we keep the logic as is, just ensuring consistency.
    const randomBytes = crypto.randomBytes(16);
    const uuid = uuidv4({ random: randomBytes });
    return uuid;
  };
  const questionid = generateQuestionId();
  
  // 👇 CHANGE 2: Use indexed placeholders ($1, $2, $3, $4, $5)
  const askQuery = `INSERT INTO questions (questionid, userid, title, description, tag) VALUES ($1, $2, $3, $4, $5)`;
  
  try {
    // 👇 CHANGE 3: Use db.query() instead of mysqlconnection.query()
    await db.query(askQuery, [
      questionid,
      userid,
      title,
      description,
      tag,
    ]);
    return res.status(StatusCodes.CREATED).json({ msg: "Question asked!" });
  } catch (error) {
    console.log(error.message);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ msg: "something went wrong, try again later!" });
  }
};


// Get all questions
const getAllQuestions = async (req, res) => {
  try {
    // Note: PostgreSQL's NOW() is generally equivalent to MySQL's NOW()
    const fetchQuestions = `
      SELECT 
        questions.title,
        questions.questionid,
        questions.userid,
        Users.username,
        NOW() AS createdAt
      FROM questions
      LEFT JOIN Users ON questions.userid = Users.userid
      ORDER BY questions.id DESC
    `;

    // 👇 CHANGE 4: Remove array destructuring. The result array is on .rows
    const result = await db.query(fetchQuestions);
    const questions = result.rows; 

    return res.status(StatusCodes.OK).json({ questions });
  } catch (error) {
    console.log(error.message);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ msg: "Something went wrong, try again later!" });
  }
};



// Get single question

async function getSingleQuestion(req, res) {
  try {
    const { questionid } = req.query;

    // 👇 CHANGE 5: Use indexed placeholder ($1)
    const fetchSingleQuestion = `
      SELECT 
        questions.questionid, 
        questions.title, 
        questions.description, 
        questions.userid, 
        Users.username
      FROM questions
      LEFT JOIN Users ON questions.userid = Users.userid
      WHERE questions.questionid = $1
      ORDER BY questions.id DESC
    `;

    // 👇 CHANGE 6: Remove array destructuring. The rows are on .rows
    const result = await db.query(fetchSingleQuestion, [questionid]);
    const rows = result.rows;

    return res.status(StatusCodes.OK).json({ questions: rows });
  } catch (error) {
    console.error("Backend error:", error.message);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ msg: "Something went wrong, try again later!" });
  }
}

// Edit Question
const editQuestion = async (req, res) => {
  const { questionid } = req.params;
  const { userid, title, description } = req.body;

  // Verify ownership
  // 👇 CHANGE 7: Use db.query(), remove array destructuring, use $1, $2 placeholders
  const verifyResult = await db.query(
    "SELECT * FROM questions WHERE questionid = $1 AND userid = $2",
    [questionid, userid]
  );
  const rows = verifyResult.rows;

  if (rows.length === 0)
    return res
      .status(StatusCodes.FORBIDDEN)
      .json({ message: "You can only edit your own question" });

  // 👇 CHANGE 8: Use $1, $2, $3 placeholders
  await db.query(
    "UPDATE questions SET title = $1, description = $2 WHERE questionid = $3",
    [title, description, questionid]
  );

  res.json({ message: "Question updated" });
};

// Delete Question
const deleteQuestion = async (req, res) => {
  const { questionid } = req.params;
  const { userid } = req.body;

  // Verify ownership
  // 👇 CHANGE 9: Use db.query(), remove array destructuring, use $1, $2 placeholders
  const verifyResult = await db.query(
    "SELECT * FROM questions WHERE questionid = $1 AND userid = $2",
    [questionid, userid]
  );
  const rows = verifyResult.rows;

  if (rows.length === 0)
    return res
      .status(StatusCodes.FORBIDDEN)
      .json({ message: "You can only delete your own question" });

  // 👇 CHANGE 10: Use $1 placeholder
  await db.query("DELETE FROM questions WHERE questionid = $1", [
    questionid,
  ]);
  res.json({ message: "Question deleted" });
};

// (Keeping your commented out ask GPT code intact)

module.exports = {
  getAllQuestions,
  askQuestion,
  // askgpt,
  getSingleQuestion,
  editQuestion,
  deleteQuestion,
};