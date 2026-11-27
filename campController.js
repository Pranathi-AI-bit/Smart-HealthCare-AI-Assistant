const Camp = require("../models/Camp");

// ==========================================
// ADD CAMP
// ==========================================

const addCamp = async (req, res) => {

    try {

        const {
            title,
            description,
            campDate,
            campTime,
            location,
            district,
            state,
            organizer,
            contactNumber,
            campType
        } = req.body;

        // Check required fields

        if (
            !title ||
            !description ||
            !campDate ||
            !campTime ||
            !location ||
            !district ||
            !state ||
            !organizer ||
            !contactNumber ||
            !campType
        ) {

            return res.status(400).json({
                success: false,
                message: "Please fill all camp details"
            });

        }

        // Create camp

        const camp = await Camp.create({

            title,
            description,
            campDate,
            campTime,
            location,
            district,
            state,
            organizer,
            contactNumber,
            campType,

            // If login middleware gives user id
            createdBy: req.user?.id || null
        });

        return res.status(201).json({

            success: true,

            message: "Medical camp added successfully",

            camp

        });

    } catch (error) {

        console.error(
            "Add Camp Error:",
            error
        );

        return res.status(500).json({

            success: false,

            message: "Failed to add medical camp"

        });

    }
};


// ==========================================
// GET ALL CAMPS
// ==========================================

const getAllCamps = async (req, res) => {

    try {

        const camps = await Camp.find()
            .sort({ campDate: 1 });

        return res.status(200).json({

            success: true,

            camps

        });

    } catch (error) {

        console.error(
            "Get Camps Error:",
            error
        );

        return res.status(500).json({

            success: false,

            message: "Failed to get camps"

        });

    }
};


module.exports = {

    addCamp,
    getAllCamps

};