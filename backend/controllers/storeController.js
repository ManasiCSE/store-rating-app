const db = require("../config/db");

//fetch all store with avg ratings
exports.getStores = (req, res) => {
  // LEFT JOIN used to store even without ratings
  const sql = `
    SELECT 
      stores.*,
      AVG(ratings.rating) AS averageRating
    FROM stores
    LEFT JOIN ratings
    ON stores.id = ratings.store_id
    GROUP BY stores.id
  `;

  db.query(sql, (err, result) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to fetch stores",
      });
    }

    res.json(result);
  });
};

// add new store into database
exports.createStore = (req, res) => {
  const { name, email, address, owner_id } = req.body;

  const sql =
    "INSERT INTO stores (name,email,address,owner_id) VALUES (?,?,?,?)";

  db.query(
    sql,
    [name, email, address, owner_id || null],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to create store",
          error: err,
        });
      }

      res.status(201).json({
        message: "Store created successfully",
      });
    }
  );
};