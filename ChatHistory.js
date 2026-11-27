
const mongoose = require("mongoose");

const chatHistorySchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        role: {
            type: String,
            required: true,
            enum: [
                "patient",
                "doctor",
                "medical_student"
            ]
        },

        messages: [
            {
                sender: {
                    type: String,
                    enum: ["user", "assistant"],
                    required: true
                },

                message: {
                    type: String,
                    required: true
                },

                createdAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ]
    },
    {
        timestamps: true
    }
);
chatHistorySchema.index(
  { userId: 1, role: 1 },
  { unique: true }
);
module.exports = mongoose.model(
    "ChatHistory",
    chatHistorySchema
);
