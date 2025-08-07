import express from "express";
import bodyParser from "body-parser";
import axios from "axios";
import pg from "pg";

const app = express();
const port = 3000;

const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "books",
  password: "Metakmetakmetak1",
  port: 5432,
});

db.connect();
app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: true }));

//Start with simple CSS
//**fix a part where book cannot be found and way error is displayed
// Edge case and add error displaying to user there where its missing

async function displayBooks(input) {
  const bookName = input;
  try {
    const result = await axios.get(
      `https://openlibrary.org/search.json?title=${bookName}`
    );
    const books = result.data.docs;
    return books;
  } catch (error) {
    console.log(error);
  }
}

async function getBooks(sort) {
  const result = await db.query(`SELECT * FROM books ORDER BY   ${sort}`);
  const bookSelection = result.rows;
  return bookSelection;
}

async function bookCheck(title, author, cover) {
  const bookToCheck = await db.query(
    "SELECT * FROM books WHERE title = $1 AND author=$2 AND coverurl=$3",
    [title, author, cover]
  );
  return bookToCheck;
}

app.get("/", async (req, res) => {
  const sortBy = req.query.sort || "date_desc";
  let orderByClause;

  switch (sortBy) {
    case "rating_asc":
      orderByClause = "rating ASC";
      break;
    case "rating_desc":
      orderByClause = "rating DESC";
      break;
    case "title_asc":
      orderByClause = "title ASC";
      break;
    case "title_desc":
      orderByClause = "title DESC";
      break;
    case "date_asc":
      orderByClause = "date ASC";
      break;
    default:
      orderByClause = "date DESC";
      break;
  }
  res.render("index.ejs", { books: await getBooks(orderByClause), sortBy });
});

app.post("/displayBooks", async (req, res) => {
  const bookName = req.body.book;
  const books = await displayBooks(bookName);
  let sortBy = "title DESC";
  if (books.length === 0) {
    res.render("index.ejs", {
      error: "Book not found...",
      sortBy,
      books: await getBooks(sortBy),
    });
  } else {
    res.render("displayBooks.ejs", { books: books, bookTitle: bookName });
  }
});

app.post("/chooseBook", async (req, res) => {
  const title = req.body.title;
  const author = req.body.author;
  const coverurl = req.body.cover;
  const book = { title, author, coverurl };
  res.render("book.ejs", { book: book });
});

app.post("/chooseBook/save", async (req, res) => {
  const title = req.body.title;
  const author = req.body.author;
  const coverurl = req.body.coverurl;
  const description = req.body.description;
  const rating = req.body.rating;
  const newDate = new Date();
  const date = newDate.toLocaleDateString();
  const checkedBook = await bookCheck(title, author, coverurl);
  if (checkedBook.rows[0]) {
    console.log("That version of the book already exists!");
    console.log(checkedBook.rows[0]);

    return res.redirect("/");
  }
  try {
    const result = await db.query(
      `INSERT INTO BOOKS (title,author,description,rating,coverurl,date) VALUES ($1,$2,$3,$4,$5,$6)`,
      [title, author, description, rating, coverurl, date]
    );
    console.log(`Succesfully added new book: ${title}`);
  } catch (error) {
    console.log(error);
  }

  res.redirect("/");
});

app.post("/toUpdate", async (req, res) => {
  const id = req.body.id;
  const title = req.body.title;
  const author = req.body.author;
  const date = req.body.date;
  const coverurl = req.body.coverurl;
  const description = req.body.description;

  const book = {
    id,
    title,
    author,
    date,
    coverurl,
    description,
  };

  res.render("book.ejs", { bookToUpdate: book });
});

app.post("/toUpdate/update", async (req, res) => {
  const id = req.body.id;
  const description = req.body.description;
  const rating = req.body.rating;
  const newDate = new Date();
  const date = newDate.toLocaleDateString();
  const title = req.body.title;

  try {
    const book = await db.query(
      `UPDATE books SET description = $1, rating = $2, date = $3 WHERE id = $4 `,
      [description, rating, date, id]
    );
    console.log(`Succesfully updated book < ${title}> in books database!`);
  } catch (error) {
    console.log("Erro has occured: ", error);
  }
  res.redirect("/");
});

app.post("/delete", async (req, res) => {
  const id = req.body.id;
  try {
    const result = await db.query("DELETE FROM books WHERE id = $1", [id]);
    console.log(`Succesfully deleted book: ${req.body.title}`);
  } catch (error) {
    console.log("No such book to delete! ", error);
  }
  res.redirect("/");
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
