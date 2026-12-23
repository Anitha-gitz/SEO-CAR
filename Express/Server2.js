import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';
import bodyParser from 'body-parser';
import { GoogleGenerativeAI } from '@google/generative-ai';  // Import Gemini API

dotenv.config({ path: '.env' });

const app = express();
app.use(cors());
app.use(bodyParser.json());

mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const carSchema = new mongoose.Schema({
  price: Number,
  color: String,
  seats: Number,
  fuel_type: String,
  tier_type: String,
  model: String,
  car_type: String,
  mileage: String,
  brand: String,
  engine_model: String,
  image: String,
}, { collection: 'demo_tb' });

const Car = mongoose.model('demo_tb', carSchema);

// Initialize Gemini API (with your actual API key)
const geminiApiKey = "AIzaSyCQL8lby5QfqglJkcBGj3JegrbUjPfZYUs"; // Replace with your actual API Key
const genAI = new GoogleGenerativeAI(geminiApiKey);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// POST endpoint for AI-powered car search
// POST endpoint for AI-powered car search
app.post("/cars/ai-search", async (req, res) => {
    try {
      const { query } = req.body;
  
      if (!query) {
        return res.status(400).json({ error: "Query is required" });
      }
  
      console.log("Received query:", query);
  
      // Generate a prompt for Gemini based on the user query
      const prompt = `Parse the following user query into structured filters for a car search: "${query}". Provide output as a JSON object containing keys like color, priceRange, car_type, brand, engine_model, etc. If any filter is not mentioned, leave it empty (e.g., [] or {}).`;
  
      // Get the response from Gemini AI
      const aiResponse = await model.generateContent(prompt);
      let filters;
      try {
        console.log("Raw AI response:", aiResponse.response.text());
  
        // Remove code block formatting (e.g., ```json ... ```)
        const cleanedResponse = aiResponse.response.text().trim().replace(/^```json|\n```$/g, '');
  
        // Try parsing the cleaned response as JSON
        filters = JSON.parse(cleanedResponse);
      } catch (error) {
        console.error("Error parsing AI response:", error);
        return res.status(500).json({ error: "Failed to parse AI response" });
      }
  
      console.log("Parsed filters:", filters);
  
      // Map AI response to MongoDB query fields
      // Map AI response to MongoDB query fields
const mongoFilters = {};

// Only add filters that are not empty and are valid according to the schema
if (filters.color && filters.color.length > 0) mongoFilters.color = filters.color;
if (filters.price && filters.price.length > 0) mongoFilters.price = filters.price;
if (filters.car_type && filters.car_type.length > 0) mongoFilters.car_type = filters.car_type;
if (filters.engine_model && filters.engine_model.length > 0) mongoFilters.engine_model = filters.engine_model;
if (filters.fuel_type && filters.fuel_type.length > 0) mongoFilters.fuel_type = filters.fuel_type;
if (filters.seats && filters.seats.length > 0) mongoFilters.seats = filters.seats;
if (filters.tier_type && filters.tier_type.length > 0) mongoFilters.tier_type = filters.tier_type;

console.log("MongoDB filters:", mongoFilters);

// Fetch the cars based on the generated filters
const searchResults = await Car.find(mongoFilters);
res.json(searchResults);

    } catch (error) {
      console.error("Error during AI-powered search:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });
  
  

// Basic route for testing the API
app.get('/', (req, res) => res.send('Welcome to the Car API'));


app.get('/car_tb', async (req, res) => {
    const filters = {};
  
    // Parse filters from query params
    Object.entries(req.query).forEach(([key, value]) => {
      if (value) {
        if (key === 'price') {
          // Handle price ranges
          if (value === '3L to 10L') {
            filters.price = { $gte: 300000, $lte: 1000000 };
          } else if (value === '10L to 20L') {
            filters.price = { $gte: 1000000, $lte: 2000000 };
          } else if (value === '20L to 40L') {
            filters.price = { $gte: 2000000, $lte: 4000000 };
          } else if (value === 'above 50L') {
            filters.price = { $gte: 5000000 };
          }
        } else if (key === 'seats') {
          filters.seats = parseInt(value);
        } else {
          filters[key] = value;
        }
      }
    });
  
    try {
      const cars = await Car.find(filters);
      res.json(cars);
    } catch (err) {
      res.status(500).json({ message: 'Error retrieving cars', error: err });
    }
  });


// Start the server
const PORT = 9000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
