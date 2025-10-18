// 👇 CHANGE 1: Change import name to 'db'
const db = require("../db/dbconfig");
const { StatusCodes } = require("http-status-codes");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// register 
const register = async (req, res) => {
  const { username, firstname, lastname, email, password } = req.body;
  
  if (!username || !firstname || !lastname || !email || !password) {
    return res
      .status(StatusCodes.BAD_REQUEST)
      .json({ msg: "please provide all information" });
  }
  
  try {
    // 👇 CHANGE 2 & 3: Use db.query(), remove array destructuring, use $1, $2 placeholders
    const checkUserResult = await db.query(
      "SELECT username, userid FROM Users WHERE username = $1 OR email = $2",
      [username, email]
    );
    const user = checkUserResult.rows; // Get rows from .rows
    
    if (user.length > 0) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ msg: "user already registered" });
    }
    
    if (password.length < 8) { // Changed <= 8 to < 8 for better logic
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ msg: "password must be at least 8 characters" });
    }
    
    // encrypt password
    const salt = await bcrypt.genSalt(10);
    const hashedpassword = await bcrypt.hash(password, salt);

    // 👇 CHANGE 4: Use indexed placeholders ($1 through $5). Added RETURNING to get new ID (best practice)
    const insertQuery = `
      INSERT INTO Users (username, firstname, lastname, email, password) 
      VALUES ($1, $2, $3, $4, $5)
      RETURNING userid`; // Added RETURNING userid 
      
    await db.query(insertQuery, [
      username,
      firstname,
      lastname,
      email,
      hashedpassword,
    ]);
    
    return res.status(StatusCodes.CREATED).json({ msg: "user register" });
  } catch (err) {
    console.log(err.message);
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ msg: "An unexpected error occurred,'something went wrong'" });
  }
};

// login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      msg: "please enter all required fields",
    });
  }

  try {
    // 👇 CHANGE 5 & 6: Use db.query(), remove array destructuring, use $1 placeholder
    const loginResult = await db.query(
      "SELECT username, userid, password FROM Users WHERE email = $1",
      [email]
    );
    const userRows = loginResult.rows;

    if (userRows.length === 0) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        msg: "invalid credential",
      });
    }

    // Since we only expect one user per email, we use userRows[0]
    const user = userRows[0]; 
    
    // compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ msg: "invalid credential" });
    }
    
    // create jwt token
    const username = user.username;
    const userid = user.userid;
    const token = jwt.sign({ username, userid }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    
    res.status(StatusCodes.OK).json({ 
      msg: "user login successfully", 
      token, 
      user: { username, userid } 
    });
  } catch (err) {
    console.log(err.message);
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ msg: "An unexpected error occurred,'something went wrong'" });
  }
};

// check user
const checkuser = async (req, res) => {
  // req.user is populated by the authMiddleware (which we will convert next)
  username = req.user.username;
  userid = req.user.userid;
  res.status(StatusCodes.OK).json({ msg: "valid user", username, userid });
};

module.exports = { register, checkuser, login };