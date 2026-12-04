import mongoose from "mongoose";
const roomSchema = new mongoose.Schema({
    houseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "House",
    },
    roomNumber: String,
    title: String,
    price: Number,
    area: Number,
    status: {
        type: String,
        default: "available",
    },
});    

const Room = mongoose.model("Room", roomSchema);
export default Room;
