const mongoose = require("mongoose");

const campSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        campDate: {
            type: Date,
            required: true
        },

        campTime: {
            type: String,
            required: true
        },

        location: {
            type: String,
            required: true,
            trim: true
        },

        district: {
            type: String,
            required: true,
            trim: true
        },

        state: {
            type: String,
            required: true,
            trim: true
        },

        organizer: {
            type: String,
            required: true,
            trim: true
        },

        contactNumber: {
            type: String,
            required: true
        },

        campType: {
            type: String,
            required: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Camp", campSchema);