const fs = require('node:fs/promises');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'data', 'history.json');

let queue = Promise.resolve();

function addToQueue(task) {
  const result = queue.then(task);
  queue = result.catch(function () {});
  return result;
}

async function readFile() {
  let text;
  try {
    text = await fs.readFile(FILE, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    console.error('history.json is corrupted:', err.message);
    throw new Error('History file is corrupted');
  }
}

async function writeFile(items) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(items, null, 2));
}

function addEntry(entry) {
  return addToQueue(async function () {
    const items = await readFile();
    items.push(entry);
    await writeFile(items);
  });
}

function getEntries(limit) {
  return addToQueue(async function () {
    const items = await readFile();
    return items.reverse().slice(0, limit);
  });
}

function clearEntries() {
  return addToQueue(function () {
    return writeFile([]);
  });
}

module.exports = { addEntry, getEntries, clearEntries };
