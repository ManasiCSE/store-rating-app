// entry point of the main backend
// initializes Express server and middlewere

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

// middleware configuration
// enables frontend access and JSON parsin

app.use(cors());
app.use(express.json());
require("./config/db");

app.get("/", (req, res) => {
  res.send("Backend Running");
});

const authRoutes = require("./routes/authRoutes");
const storeRoutes = require("./routes/storeRoutes");

//app routs
app.use("/api/auth", authRoutes);
app.use("/api/stores", storeRoutes);

const PORT = process.env.PORT || 5000;

//backend server start
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});