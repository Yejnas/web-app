require('dotenv').config(); // Загружает переменные из файла .env в process.env

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');



const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({extended: true}));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const apiRoutes = require('./routes/api');

mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("Connected to MDB"))
.catch((err)=>console.error("Error, MDB is not connected: ", err));

app.use('/api', apiRoutes);


app.listen(PORT, ()=>{
  console.log(`Server is running on: http://localhost:${PORT}`);
});

