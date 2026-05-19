const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// create new user acc
// password is hashed before save into database
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, address, role } = req.body;

    // bcrypt used for password encryption
    const hashedPassword = await bcrypt.hash(password, 10);

    const sql =
      "INSERT INTO users (name,email,password,address,role) VALUES (?,?,?,?,?)";

    db.query(
      sql,
      [name, email, hashedPassword, address, role || "user"],
      (err, result) => {
        if (err) {
          return res.status(500).json({
            message: "Registration failed",
            error: err,
          });
        }

        res.status(201).json({
          message: "User registered successfully",
        });
      }
    );
  } catch (error) {
    res.status(500).json({
      message: "Server error",
    });
  }
};

//verify user credential and generate JWT token
exports.loginUser = (req, res) => {
  try {
    const { email, password } = req.body;

    const sql = "SELECT * FROM users WHERE email=?";

    db.query(sql, [email], async (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Server error",
        });
      }

      if (result.length === 0) {
        return res.status(400).json({
          message: "User not found",
        });
      }

      const user = result[0];

      const isMatch = await bcrypt.compare(
        password,
        user.password
      );

      if (!isMatch) {
        return res.status(400).json({
          message: "Invalid password",
        });
      }

      //generates authentication token for protected routes
      const token = jwt.sign(
        {
          id: user.id,
          role: user.role,
        },
        process.env.JWT_SECRET,
        {
          expiresIn: "7d",
        }
      );

      res.json({
        message: "Login successful",
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
    });
  }
};