const express = require("express");

const router = express.Router();

const {
    addCamp,
    getAllCamps
} = require("../controllers/campController");


// ADD CAMP

router.post(
    "/add",
    addCamp
);


// GET ALL CAMPS

router.get(
    "/all",
    getAllCamps
);


module.exports = router;