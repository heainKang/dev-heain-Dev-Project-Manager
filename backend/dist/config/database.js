"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeDatabase = exports.AppDataSource = void 0;
const typeorm_1 = require("typeorm");
const path_1 = __importDefault(require("path"));
const Project_1 = require("../entities/Project");
const ApiEndpoint_1 = require("../entities/ApiEndpoint");
const Task_1 = require("../entities/Task");
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'sqlite',
    database: path_1.default.join(__dirname, '../../database.sqlite'),
    synchronize: true,
    logging: false,
    entities: [Project_1.Project, ApiEndpoint_1.ApiEndpoint, Task_1.Task],
    migrations: [],
    subscribers: [],
});
const initializeDatabase = async () => {
    try {
        await exports.AppDataSource.initialize();
        console.log('📁 Database connected successfully');
    }
    catch (error) {
        console.error('❌ Database connection failed:', error);
        throw error;
    }
};
exports.initializeDatabase = initializeDatabase;
