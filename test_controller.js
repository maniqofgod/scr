const controller = require('./backend/src/controllers/facebookController');
console.log('Available methods:');
console.log(Object.keys(controller).filter(key => typeof controller[key] === 'function'));

console.log('\nChecking uploadFromUrl:');
console.log('uploadFromUrl exists:', typeof controller.uploadFromUrl === 'function');