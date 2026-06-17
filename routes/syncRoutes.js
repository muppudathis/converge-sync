const express = require("express");
const {
  runSync,
  runSourceSync,
  listRecords,
  listCursors
} = require("../controllers/syncController");

const router = express.Router();

router.post("/run", runSync);
router.post("/run/:source", runSourceSync);
router.get("/records", listRecords);
router.get("/cursors", listCursors);

module.exports = router;
