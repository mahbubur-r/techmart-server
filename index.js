const express = require('express');
const cors = require('cors');
require('dotenv').config()
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const port = process.env.PORT || 3000;

// console.log(process.env);

// middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.xr2sv5h.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

// normal get
app.get('/', (req, res) => {
    res.send('TechMart server is running')
})

async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();

        // Send the info to the db
        const db = client.db('techmartDB');
        const productsCollection = db.collection('products');
        // login users
        const usersCollection = db.collection('users')
        const addedProductsCollection = db.collection('added_products')
        const ordersCollection = db.collection('orders')

        // login users API from login 
        app.post('/users', async (req, res) => {
            const newUser = req.body;
            const email = req.body.email;
            const query = { email: email }
            const existingUser = await usersCollection.findOne(query);

            if (existingUser) {
                res.send({ message: 'user already exits. do not need to insert again' })
            }
            else {
                const result = await usersCollection.insertOne(newUser);
                res.send(result);
            }
        })

        // get user by email
        app.get('/users/:email', async (req, res) => {
            const email = req.params.email;
            const query = { email: email };
            const result = await usersCollection.findOne(query);
            res.send(result);
        })

        // Read-search or find data from db
        app.get('/products', async (req, res) => {
            // const projectFields = {_id: 0, title: 1,category: 1,description:1 }
            // sort 1 or -1, limit(5), 
            // const cursor = productCollection.find().sort({price_min: -1}).skip(2).limit(5).project(projectFields);
            console.log(req.query);
            // const email = req.query.email;
            // const query = {};
            // if (email) {
            //     query.email = email;
            // }
            // const cursor = productCollection.find(query);
            const cursor = productsCollection.find();
            const result = await cursor.toArray();
            res.send(result)
        })

        // Top Products API
        app.get('/top-products', async (req, res) => {
            // const cursor = productsCollection.find().sort({ created_at: -1 }).limit(6);
            // const cursor = productsCollection.find().sort({ ratingAvg: -1 }).limit(6);
            const cursor = productsCollection.find().sort({ ratingAvg: -1 }).limit(6);
            const result = await cursor.toArray();
            res.send(result);
        })

        // Read-search or find by ID
        app.get('/products/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await productsCollection.findOne(query);
            res.send(result);
        })

        // Post--send data to db 
        app.post('/products', async (req, res) => {
            const newProduct = req.body;
            const result = await productsCollection.insertOne(newProduct);
            res.send(result)
        })
        // Update db data
        app.patch('/products/:id', async (req, res) => {
            const id = req.params.id;
            const updatedProduct = req.body;
            const query = { _id: new ObjectId(id) }
            const update = { $set: { name: updatedProduct.name, price: updatedProduct.price } }
            const result = await productsCollection.updateOne(query, update)
            res.send(result)
        })
        // MY ADDED PRODUCTS RELATED API
        // add new product related API
        app.post('/added_products', async (req, res) => {
            const addNewProduct = req.body;
            const result = await addedProductsCollection.insertOne(addNewProduct);
            res.send(result)
        })
        // find new product related API
        app.get('/added_products', async (req, res) => {
            const email = req.query.email;
            const query = {};
            if (email) {
                query.email = email;
            }
            const cursor = addedProductsCollection.find(query);
            // const cursor = addedProductsCollection.find();
            const result = await cursor.toArray();
            res.send(result);
        })
        // find new product related API by ID
        app.get('/added_products/:id', async (req, res) => {
            const id = req.params.id;
            console.log("Received ID:", id);
            const query = { _id: new ObjectId(id) }
            const result = await addedProductsCollection.findOne(query);
            res.send(result);
        })

        app.delete('/added_products/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await addedProductsCollection.deleteOne(query);
            res.send(result);
        })

        app.put("/added_products/:id", async (req, res) => {
            try {
                const id = req.params.id;
                const updatedProduct = req.body;

                const query = { _id: new ObjectId(id) };

                const updateDoc = {
                    $set: {
                        title: updatedProduct.title,
                        description: updatedProduct.description,
                        price: updatedProduct.price,
                        category: updatedProduct.category,
                        image: updatedProduct.image,
                    },
                };

                const result = await addedProductsCollection.updateOne(query, updateDoc);

                res.send(result);
            } catch (error) {
                console.error("Error updating product:", error);
                res.status(500).send({ message: "Error updating product", error });
            }
        });

        // --------------ORDER DATA API START HERE-------------------

        // Add a product to orders list
        app.post('/orders', async (req, res) => {
            const orderData = req.body;
            const result = await ordersCollection.insertOne(orderData);
            res.send(result);
        });
        app.get('/orders', async (req, res) => {
            const cursor = ordersCollection.find()
            const result = await cursor.toArray();
            res.send(result);
        })

        // Get orders by ID
        app.get('/orders/:id', async (req, res) => {
            const id = req.params.id;
            console.log("Received ID:", id);
            const query = { _id: new ObjectId(id) }
            const result = await ordersCollection.findOne(query);
            res.send(result);
        })
        // Get orders by user email
        app.get('/orders/user/:email', async (req, res) => {
            const email = req.params.email;

            try {
                const cursor = ordersCollection.find({ userEmail: email });
                const result = await cursor.toArray();
                res.send(result);
            } catch (err) {
                console.error(err);
                res.status(500).send({ error: "Failed to fetch orders for user" });
            }
        });

        app.delete('/orders/:id', async (req, res) => {
            const id = req.params.id;

            try {
                const result = await ordersCollection.deleteOne({ _id: id });
                if (result.deletedCount === 0) {
                    return res.status(404).send({ error: "Order not found" });
                }
                res.send({ success: true, message: "Order removed successfully" });
            } catch (err) {
                console.error(err);
                res.status(500).send({ error: "Failed to remove the order" });
            }
        });

        // ORDER DATA API END HERE--------------------------------
        // Delete db data
        app.delete('/products/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await productsCollection.deleteOne(query);
            res.send(result);
        })

        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
// call the upper function 
run().catch(console.dir);

app.listen(port, () => {
    console.log(`TechMart server is running on port: ${port}`);

})