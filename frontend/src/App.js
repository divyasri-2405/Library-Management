import React, { useState } from 'react';
import './App.css';

const apiUrl = 'http://localhost:5000';

function App() {
    const [page, setPage] = useState('login');
    const [books, setBooks] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [newBook, setNewBook] = useState({ title: '', author: '' });

    // ✅ NEW state to handle remove by title
    const [removeTitle, setRemoveTitle] = useState('');

    const xhrRequest = (method, url, data, callback) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        xhr.withCredentials = true;
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.onreadystatechange = () => {
            if (xhr.readyState === 4) {
                const response = xhr.responseText.trim() ? JSON.parse(xhr.responseText) : {};
                callback(response);
            }
        };
        xhr.send(data ? JSON.stringify(data) : null);
    };

    const signup = () => {
        xhrRequest('POST', `${apiUrl}/signup`, { username, password }, (res) => {
            if (res.success) setPage('login');
            else alert(res.message);
        });
    };

    const login = () => {
        xhrRequest('POST', `${apiUrl}/login`, { username, password }, (res) => {
            if (res.success) {
                setPage('homePage');
                fetchBooks();
                fetchFavorites();
            } else {
                alert(res.message);
            }
        });
    };

    const logout = () => {
        xhrRequest('POST', `${apiUrl}/logout`, null, (res) => {
            if (res.success) {
                setPage('login');
                setBooks([]);
                setFavorites([]);
                setSearchResults([]);
            }
        });
    };

    const fetchBooks = () => {
        xhrRequest('GET', `${apiUrl}/books`, null, (data) => {
            if (Array.isArray(data)) {
                setBooks(data);
            } else {
                setBooks([]);
            }
        });
    };

    const fetchFavorites = () => {
        xhrRequest('GET', `${apiUrl}/favorites`, null, (data) => {
            if (Array.isArray(data)) {
                setFavorites(data);
            } else {
                setFavorites([]);
            }
        });
    };

    const addFavorite = (bookId) => {
        xhrRequest('POST', `${apiUrl}/favorite`, { bookId }, (res) => {
            if (res.success) fetchFavorites();
        });
    };

    const removeFavorite = (bookId) => {
        xhrRequest('DELETE', `${apiUrl}/favorite/${bookId}`, null, (res) => {
            if (res.success) fetchFavorites();
        });
    };

    const searchBooks = () => {
        if (!searchQuery.trim()) {
            alert("Please enter a search query!");
            return;
        }

        xhrRequest('GET', `${apiUrl}/search?query=${encodeURIComponent(searchQuery)}`, null, (data) => {
            if (Array.isArray(data)) {
                setSearchResults(data);
            } else {
                setSearchResults([]);
                alert('No books found!');
            }
        });
    };

    const clearSearch = () => {
        setSearchQuery('');
        setSearchResults([]);
    };

    const addBook = () => {
        if (!newBook.title || !newBook.author) {
            alert('Please enter both title and author');
            return;
        }

        xhrRequest('POST', `${apiUrl}/book`, newBook, (res) => {
            if (res.success) {
                alert(res.message);
                setNewBook({ title: '', author: '' });
                fetchBooks(); // Refresh the book list
            } else {
                alert(res.message);
            }
        });
    };

    // ✅ NEW: Remove book by title (instead of listing books)
    const removeBookByTitle = () => {
        if (!removeTitle.trim()) {
            alert('Please enter a book title to remove');
            return;
        }

        // First, find the book with that title
        const matchingBook = books.find(book => book.title.toLowerCase() === removeTitle.toLowerCase());

        if (!matchingBook) {
            alert('Book not found with that title');
            return;
        }

        xhrRequest('DELETE', `${apiUrl}/book/${matchingBook._id}`, null, (res) => {
            if (res.success) {
                alert(res.message);
                setRemoveTitle('');
                fetchBooks(); // Refresh books
            } else {
                alert(res.message);
            }
        });
    };

    return (
        <div className="App">
            <h1>📚 Library Management</h1>

            {page === 'login' && (
                <div className="form">
                    <h2>Login</h2>
                    <input placeholder="Username" onChange={e => setUsername(e.target.value)} /><br />
                    <input placeholder="Password" type="password" onChange={e => setPassword(e.target.value)} /><br />
                    <button onClick={login}>Login</button>
                    <p onClick={() => setPage('signup')}>Don't have an account? Signup</p>
                </div>
            )}

            {page === 'signup' && (
                <div className="form">
                    <h2>Signup</h2>
                    <input placeholder="Username" onChange={e => setUsername(e.target.value)} /><br />
                    <input placeholder="Password" type="password" onChange={e => setPassword(e.target.value)} /><br />
                    <button onClick={signup}>Signup</button>
                    <p onClick={() => setPage('login')}>Already have an account? Login</p>
                </div>
            )}

            {page === 'homePage' && (
                <div>
                    <h2>Welcome, {username}!</h2>
                    <nav>
                        <button onClick={() => { setPage('booksListPage'); fetchBooks(); }}>📚 All Books</button>
                        <button onClick={() => { setPage('searchAddBooksPage'); fetchBooks(); clearSearch(); }}>➕ Search & Add Books</button>
                        <button onClick={() => { setPage('favoritesPage'); fetchFavorites(); }}>❤️ My Favorites</button>
                    </nav>
                    <button onClick={logout}>Logout</button>
                </div>
            )}

            {page === 'booksListPage' && (
                <div>
                    <button onClick={() => setPage('homePage')}>🏠 Home</button>
                    <button onClick={logout}>Logout</button>

                    <h2>All Books List</h2>
                    <ul>
                        {books.map(book => (
                            <li key={book._id}>
                                {book.title} by {book.author}
                                <button onClick={() => addFavorite(book._id)}>❤️ Favorite</button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {page === 'searchAddBooksPage' && (
                <div>
                    <button onClick={() => setPage('homePage')}>🏠 Home</button>
                    <button onClick={logout}>Logout</button>

                    <h2>Search Books</h2>
                    <input
                        placeholder="Search by title or author"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                    <button onClick={searchBooks}>Search</button>
                    <button onClick={clearSearch}>Clear Search</button>

                    {searchResults.length > 0 && (
                        <div>
                            <h3>Search Results</h3>
                            <ul>
                                {searchResults.map(book => (
                                    <li key={book._id}>
                                        {book.title} by {book.author}
                                        <button onClick={() => addFavorite(book._id)}>❤️ Favorite</button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <h2>Add a New Book</h2>
                    <input
                        placeholder="Book Title"
                        value={newBook.title}
                        onChange={e => setNewBook({ ...newBook, title: e.target.value })}
                    /><br />
                    <input
                        placeholder="Book Author"
                        value={newBook.author}
                        onChange={e => setNewBook({ ...newBook, author: e.target.value })}
                    /><br />
                    <button onClick={addBook}>Add Book</button>

                    {/* ✅ REMOVE BOOK BY TITLE SECTION */}
                    <h2 style={{ marginTop: '30px' }}>Remove a Book by Title</h2>
                    <input
                        placeholder="Book Title to Remove"
                        value={removeTitle}
                        onChange={e => setRemoveTitle(e.target.value)}
                    /><br />
                    <button
                        onClick={removeBookByTitle}
                        style={{ marginTop: '10px', color: 'white', backgroundColor: 'red' }}
                    >
                        ❌ Remove Book
                    </button>
                </div>
            )}

            {page === 'favoritesPage' && (
                <div>
                    <button onClick={() => setPage('homePage')}>🏠 Home</button>
                    <button onClick={logout}>Logout</button>

                    <h2>My Favorite Books</h2>
                    <ul>
                        {favorites.map(book => (
                            <li key={book._id}>
                                {book.title} by {book.author}
                                <button onClick={() => removeFavorite(book._id)}>❌ Remove</button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default App;
