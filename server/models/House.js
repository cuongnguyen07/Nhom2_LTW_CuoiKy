import mongoose from "mongoose";

const houseSchema = new mongoose.Schema({
    name: String,
    address: String,
    description: String,
    
});    

const House = mongoose.model("House", houseSchema);
export default House;