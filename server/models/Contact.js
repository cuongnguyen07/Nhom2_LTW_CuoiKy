import mongoose from "mongoose";
const contactSchema = new mongoose.Schema({
    {
        rommId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Room",
        },
        fullName: String,
        phone: String,
        message: String,
        status: {
            type: String,
            default: "pending",
        },
    },
    {timestamps: true}
);
const Contact = mongoose.model("Contact", contactSchema);
export default Contact;

