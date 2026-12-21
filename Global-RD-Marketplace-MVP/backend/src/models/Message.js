const mongoose = require('mongoose');
const messageSchema = new mongoose.Schema({
  squadId: { type: Number, required: true, index: true },
  senderId: { type: Number, required: true },
  senderName: { type: String, required: true },
  text: { type: String, required: true, maxlength: 2000 },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Message', messageSchema);
