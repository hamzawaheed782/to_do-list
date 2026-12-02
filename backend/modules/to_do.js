import { ObjectId } from 'mongodb';
import { getdb } from '../database/db.js';

function taskCollection() {
  return getdb().collection('tasks');
}

function validTaskId(id) {
  return ObjectId.isValid(id);
}

export async function getTasks(req, res) {
  try {
    const tasks = await taskCollection()
      .find({ userId: new ObjectId(req.user.userId) })
      .sort({ createdAt: -1 })
      .toArray();
    return res.json({ tasks });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not fetch tasks' });
  }
}

export async function addTask(req, res) {
  try {
    const task = typeof req.body.task === 'string' ? req.body.task.trim() : '';
    if (!task) return res.status(400).json({ message: 'Task text is required' });

    const result = await taskCollection().insertOne({
      userId: new ObjectId(req.user.userId),
      task,
      is_completed: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const createdTask = await taskCollection().findOne({ _id: result.insertedId });
    return res.status(201).json({ task: createdTask });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not add task' });
  }
}

export async function updateTask(req, res) {
  try {
    if (!validTaskId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    const updates = {};
    if (typeof req.body.task === 'string') {
      const task = req.body.task.trim();
      if (!task) return res.status(400).json({ message: 'Task text is required' });
      updates.task = task;
    }
    if (typeof req.body.is_completed === 'boolean') {
      updates.is_completed = req.body.is_completed;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid task fields to update' });
    }
    updates.updatedAt = new Date();

    const result = await taskCollection().findOneAndUpdate(
      { _id: new ObjectId(req.params.id), userId: new ObjectId(req.user.userId) },
      { $set: updates },
      { returnDocument: 'after' },
    );

    if (!result) return res.status(404).json({ message: 'Task not found' });
    return res.json({ task: result });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not update task' });
  }
}

export async function deleteTask(req, res) {
  try {
    if (!validTaskId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    const result = await taskCollection().deleteOne({
      _id: new ObjectId(req.params.id),
      userId: new ObjectId(req.user.userId),
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Task not found' });
    }
    return res.json({ message: 'Task deleted successfully', id: req.params.id });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not delete task' });
  }
}
