// // 1. Packages ko import kar rahe hain 
// // (Express server banane ke liye aur dotenv secret locker ke liye)
// const express = require('express');
// require('dotenv').config(); 

// // 2. Express app bana rahe hain aur uske liye ek 'Port' (darwaza) set kar rahe hain
// const app = express();
// const PORT = 5000;

// // 3. Ek simple testing route 
// // (Jab koi hamare server par aayega toh usko yeh message dikhega)
// app.get('/', (req, res) => {
//     res.send("Genie Backend is running! Magic will happen soon.");
// });

// // 4. Server ko start kar rahe hain
// app.listen(PORT, () => {
//     console.log(`Server is running on port ${PORT}`);
// });

require('dotenv').config(); // Yeh tumhari .env file se keys padhega
const { GoogleGenerativeAI } = require('@google/generative-ai'); // Yeh Gemini ka dimaag hai

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose'); // Mongoose import kiya
const Chat = require('./models/Chat');
require('dotenv').config();

const app = express();
// Middleware
app.use(cors()); // 2. Security guard ko bol diya ki sabko allow kare
app.use(express.json()); // Taaki backend JSON messages samajh sake
const PORT = 5000;

// MongoDB se connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB se connection 100% successful ho gaya!");
    })
    .catch((error) => {
        console.log("Database connection fail ho gaya:", error);
    });

app.get('/', (req, res) => {
    res.send("Genie Backend is running! Magic will happen soon.");
});

app.post('/api/chat', async (req, res) => {
    try {
        const userMessage = req.body.message;
        console.log("User ne poocha:", userMessage);

        // 1. User ka message pehle Database mein save kiya
        const newChat = new Chat({
            role: 'user',
            content: userMessage
        });
        await newChat.save();

        // 2. ASLI JADOO: Gemini API ko call lagayi
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // Hum Google ka fast aur latest model use kar rahe hain
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        // Gemini ko message diya aur uske sochne (jawab) ka wait kiya
        const result = await model.generateContent(userMessage);
        const aiResponse = result.response.text(); 
        
        console.log("Genie ka jawab:", aiResponse);

        // 3. Genie (AI) ka jawab bhi Database mein save kar liya
        const aiChat = new Chat({
            role: 'assistant',
            content: aiResponse
        });
        await aiChat.save();

        // 4. Frontend ko asli jawab bhej diya ('reply' naam se, jo frontend dhoondh raha hai)
        res.status(200).json({ success: true, reply: aiResponse });

    } catch (error) {
        console.error("Gemini API Error:", error);
        res.status(500).json({ success: false, reply: "Oops! Mere dimaag ke taar ulajh gaye hain. Thodi der baad try karo!" });
    }
});
// Purani chat history mangwane ke liye GET route
app.get('/api/chat', async (req, res) => {
    try {
        // Chat.find() hamare worker ko bolta hai ki "Godown se saare messages utha lao"
        const allChats = await Chat.find();

        // Jo messages mile, unhe hum frontend ko bhej rahe hain
        res.status(200).json({ success: true, chats: allChats });
        
    } catch (error) {
        console.log("Chat history nikalne mein error:", error);
        res.status(500).json({ success: false, text: "Error aa gaya bhaisahab!" });
    }
});
// Naya route: Saari chat database se delete karne ke liye
app.delete('/api/chat', async (req, res) => {
    try {
        // deleteMany({}) ka matlab hai database ka sab kuch uda do
        await Chat.deleteMany({}); 
        console.log("Database ekdum saaf ho gaya!");
        res.status(200).json({ success: true, message: "Chat history cleared" });
    } catch (error) {
        console.error("Delete karne mein error:", error);
        res.status(500).json({ success: false, message: "Error clearing chat" });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});