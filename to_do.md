api endpoits------
post->
    /login
    /login/register
    /auth/me/to_do
    /auth/me/to_do/:id
delete->
    /auth/me/delete/:id
put->
    /auth/me/update/:id


Database design-----
schema for login/signup->
    {
        _id:,
        name:" ",
        email:" ",
        password:" "
    }
schema for tasks->
    {
        _id:,
        task:" ",
        is_completed:bool
    }


data flow-----
login page-->login credentials-->backend(creation of user on database)-->after login a to_do page will open-->user tasks(saved on database)--->
after authentication-->
ON page->show all task on databse on the page
ON add->the given string will get stored in db
ON delete->fetch the id corresponding to the button and delete it from db
ON update->fetch the id corresponding to the button and update it on db


FR------
FR1-user can login and register 
FR2-user can create a task.
FR3-user can read all task.
FR4-user can mark task as complete.
FR5-user can delete a task.(no bulk delete)
FR6-user can update a task.


Authentication----
    jwt tokens stored in httpOnly cookie


tech stack-----
    node,express,mongodb,jwt,html,css,js


frontend-----
login/signup page:
    fetch to post data(email,password) on backend

task_bar:
    unordered list to show data and also stores the task id to delete/update from db
    fetch on add button to add task
    delete on delete button by getting corresponding id to delete task
    put on update button by getting corresponding id to update task
