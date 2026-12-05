flowchart TD
    subgraph server["server.js"]
        START[Startup]
        CONNECTDB[connectdb]
        LISTEN[app.listen]
        ROOT["app.get('/')"]
        ROUTES["app.use('/', routes)"]
        NOTFOUND["404 middleware"]
    end

    subgraph db["database/db.js"]
        GETDB[getdb]
    end

    subgraph router["modules/routes.js"]
        EXPRESS[Express Router]
        HEALTH[health handler]
        AUTHENTICATE[authenticate]
        ME[me]
        REGISTER[register]
        VERIFY[verify]
        RESEND[resendVerification]
        LOGIN[login]
        LOGOUT[logout]
        GETTASKS[getTasks]
        ADDTASK[addTask]
        UPDATETASK[updateTask]
        DELETETASK[deleteTask]
    end

    subgraph authentication["modules/authentication.js"]
        GENERATEOTP[generateOtp]
        SENDOTP[sendOtpEmail]
        SIGNTOKEN[signToken]
        SETCOOKIE[setAuthCookie]
    end

    subgraph todo["modules/to_do.js"]
        TASKCOLLECTION[taskCollection]
        VALIDID[validTaskId]
    end

    START --> CONNECTDB
    START --> ROUTES
    CONNECTDB -->|"on success"| LISTEN
    CONNECTDB -->|"on failure"| PROCESS["process.exit(1)"]

    ROOT -->|"res.render()"| EJS[index.ejs]

    ROUTES --> EXPRESS
    EXPRESS --> HEALTH
    EXPRESS --> REGISTER
    EXPRESS --> VERIFY
    EXPRESS --> RESEND
    EXPRESS --> LOGIN
    EXPRESS --> LOGOUT
    EXPRESS --> AUTHENTICATE
    AUTHENTICATE -->|"authenticated"| ME
    AUTHENTICATE -->|"authenticated"| GETTASKS
    AUTHENTICATE -->|"authenticated"| ADDTASK
    AUTHENTICATE -->|"authenticated"| UPDATETASK
    AUTHENTICATE -->|"authenticated"| DELETETASK

    REGISTER --> GENERATEOTP
    REGISTER --> SENDOTP
    REGISTER --> GETDB

    VERIFY --> GETDB
    VERIFY --> SIGNTOKEN
    VERIFY --> SETCOOKIE

    RESEND --> GENERATEOTP
    RESEND --> SENDOTP
    RESEND --> GETDB

    LOGIN --> GETDB
    LOGIN --> SIGNTOKEN
    LOGIN --> SETCOOKIE

    ME --> GETDB
    GETTASKS --> TASKCOLLECTION
    ADDTASK --> TASKCOLLECTION
    UPDATETASK --> VALIDID
    UPDATETASK --> TASKCOLLECTION
    DELETETASK --> VALIDID
    DELETETASK --> TASKCOLLECTION

    TASKCOLLECTION --> GETDB
    SENDOTP --> NODEMAILER[Nodemailer]