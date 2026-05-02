# Create project folder
mkdir social-media-dashboard
cd social-media-dashboard

# Create backend folder and files (copy all code above)
mkdir backend
cd backend

# Initialize and install dependencies
npm init -y
npm install express sqlite3 sqlite bcryptjs jsonwebtoken dotenv cors express-validator express-rate-limit helmet morgan
npm install -D nodemon

# Create all the files as shown above
# (server.js, database.js, auth.js, routes/auth.js, routes/dashboard.js, .env)

# Start the server
npm run dev