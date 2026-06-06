const mongoose = require('mongoose');

const db = () =>
{
    const mongoUri = process.env.MONGO_URI || 'mongodb://koratkrish1_db_user:Q1RU8gk6nloWPqu9@ac-uoro52b-shard-00-00.xefgnla.mongodb.net:27017,ac-uoro52b-shard-00-01.xefgnla.mongodb.net:27017,ac-uoro52b-shard-00-02.xefgnla.mongodb.net:27017/?ssl=true&replicaSet=atlas-fwco57-shard-0&authSource=admin&appName=Cluster0';
    mongoose.connect(mongoUri).then(()=>{
        console.log("Database connected successfully");
    }).catch((err)=>{
        console.log("Database connection failed: ", err);
    });
}

module.exports = db;
