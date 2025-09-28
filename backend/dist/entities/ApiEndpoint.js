"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiEndpoint = void 0;
const typeorm_1 = require("typeorm");
const Project_1 = require("./Project");
let ApiEndpoint = class ApiEndpoint {
};
exports.ApiEndpoint = ApiEndpoint;
__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'project_id', type: 'text' }),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "projectId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "method", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "path", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'request_body', type: 'text', nullable: true }),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "requestBody", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'response_body', type: 'text', nullable: true }),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "responseBody", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', default: 'planned' }),
    __metadata("design:type", String)
], ApiEndpoint.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], ApiEndpoint.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Project_1.Project, project => project.apiEndpoints),
    (0, typeorm_1.JoinColumn)({ name: 'project_id' }),
    __metadata("design:type", Project_1.Project)
], ApiEndpoint.prototype, "project", void 0);
exports.ApiEndpoint = ApiEndpoint = __decorate([
    (0, typeorm_1.Entity)('api_endpoints')
], ApiEndpoint);
