const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  userId: Number, type: String, message: String, createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Activity', schema);
