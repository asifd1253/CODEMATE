const mongoose = require("mongoose");

const participant = {
  type: mongoose.Schema.Types.ObjectId,
  required: true,
  ref: "User",
};
const messageSchema = new mongoose.Schema(
  {
    sender: participant,
    recipient: participant,
    clientId: { type: String, required: true },
    text: { type: String, maxlength: 4000 },
    file: {
      type: new mongoose.Schema(
        {
          name: String,
          size: Number,
          voiceType: String,
        },
        { _id: false },
      ),
    },
    contents: { type: Buffer, select: false },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

messageSchema.index({ sender: 1, recipient: 1, _id: -1 });
messageSchema.index({ recipient: 1, read: 1, sender: 1 });
messageSchema.index({ sender: 1, recipient: 1, clientId: 1 }, { unique: true });

module.exports = mongoose.model("Message", messageSchema);
