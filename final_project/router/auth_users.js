const express = require('express');
const jwt = require('jsonwebtoken');
let books = require("./booksdb.js");
const regd_users = express.Router();

let users = [];

// A username is valid to register when nobody else is using it
const isValid = (username) => {
  return !users.some((user) => user.username === username);
}

// Check that username and password match a registered user
const authenticatedUser = (username, password) => {
  return users.some((user) => user.username === username && user.password === password);
}

// Only registered users can log in
regd_users.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: "Invalid login. Check username and password" });
  }
  const accessToken = jwt.sign({ username }, "access", { expiresIn: 60 * 60 });
  req.session.authorization = { accessToken, username };
  return res.status(200).json({ message: "Customer successfully logged in" });
});

// Add or modify a book review
regd_users.put("/auth/review/:isbn", (req, res) => {
  const book = books[req.params.isbn];
  const review = req.query.review;
  const username = req.session.authorization.username;
  if (!book) {
    return res.status(404).json({ message: "Book not found" });
  }
  if (!review) {
    return res.status(400).json({ message: "Review text is required" });
  }
  book.reviews[username] = review;
  return res.status(200).json({
    message: `The review for the book with ISBN ${req.params.isbn} has been added/updated.`,
    reviews: book.reviews
  });
});

// Delete the logged in user's review
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const book = books[req.params.isbn];
  const username = req.session.authorization.username;
  if (!book) {
    return res.status(404).json({ message: "Book not found" });
  }
  if (!book.reviews[username]) {
    return res.status(404).json({ message: "You have no review for this book" });
  }
  delete book.reviews[username];
  return res.status(200).json({
    message: `Review for ISBN ${req.params.isbn} posted by user ${username} deleted.`,
    reviews: book.reviews
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
