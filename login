$ curl -s -c ../cookies.txt -X POST http://localhost:5000/customer/login -H 'Content-Type: application/json' -d '{"username":"testuser","password":"Testc8e63031"}'
{"message":"Customer successfully logged in"}
