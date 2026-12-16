const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

const BASE_URL = "http://localhost:5000";

// Send data as readable JSON
const sendJSON = (res, status, data) =>
  res.status(status).type('json').send(JSON.stringify(data, null, 4));

// Return every book whose field (author or title) matches the value
const findBooksBy = (field, value) =>
  Object.entries(books)
    .filter(([, book]) => book[field].toLowerCase() === value.toLowerCase())
    .map(([isbn, book]) => ({ isbn, ...book }));

public_users.post("/register", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return sendJSON(res, 400, { message: "Username and password are required" });
  }
  if (!isValid(username)) {
    return sendJSON(res, 409, { message: "User already exists" });
  }
  users.push({ username, password });
  return sendJSON(res, 201, { message: "User successfully registered. Now you can login" });
});

// Get the book list available in the shop
public_users.get('/', (req, res) => sendJSON(res, 200, books));

// Get book details based on ISBN
public_users.get('/isbn/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  return book ? sendJSON(res, 200, book) : sendJSON(res, 404, { message: "Book not found" });
});

// Get book details based on author
public_users.get('/author/:author', (req, res) => {
  const result = findBooksBy('author', req.params.author);
  return result.length ? sendJSON(res, 200, result) : sendJSON(res, 404, { message: "No books found for this author" });
});

// Get all books based on title
public_users.get('/title/:title', (req, res) => {
  const result = findBooksBy('title', req.params.title);
  return result.length ? sendJSON(res, 200, result) : sendJSON(res, 404, { message: "No books found with this title" });
});

// Get book review
public_users.get('/review/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  return book ? sendJSON(res, 200, book.reviews) : sendJSON(res, 404, { message: "Book not found" });
});

/* ------------------------------------------------------------------
   Retrieval with Axios and async/await
   ------------------------------------------------------------------ */

// Fetch data from the book shop API
const fetchFromShop = async (path) => {
  const response = await axios.get(`${BASE_URL}${path}`);
  return response.data;
};

// Get all books
const getAllBooks = async () => fetchFromShop('/');

// Get book details based on ISBN
const getBookByISBN = async (isbn) => fetchFromShop(`/isbn/${encodeURIComponent(isbn)}`);

// Get books based on author
const getBooksByAuthor = async (author) => fetchFromShop(`/author/${encodeURIComponent(author)}`);

// Get books based on title
const getBooksByTitle = async (title) => fetchFromShop(`/title/${encodeURIComponent(title)}`);

// Run one of the Axios functions and forward its result or error to the client
const handleAsync = (request) => async (req, res) => {
  try {
    return sendJSON(res, 200, await request(req.params));
  } catch (error) {
    const status = error.response ? error.response.status : 500;
    const data = error.response ? error.response.data : { message: error.message };
    return sendJSON(res, status, data);
  }
};

public_users.get('/async/books', handleAsync(() => getAllBooks()));
public_users.get('/async/isbn/:isbn', handleAsync(({ isbn }) => getBookByISBN(isbn)));
public_users.get('/async/author/:author', handleAsync(({ author }) => getBooksByAuthor(author)));
public_users.get('/async/title/:title', handleAsync(({ title }) => getBooksByTitle(title)));

module.exports.general = public_users;
module.exports.getAllBooks = getAllBooks;
module.exports.getBookByISBN = getBookByISBN;
module.exports.getBooksByAuthor = getBooksByAuthor;
module.exports.getBooksByTitle = getBooksByTitle;
