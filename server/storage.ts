import type { 
  Component, 
  Project, 
  PlacedComponent, 
  Wire,
  InsertComponent,
  InsertProject,
  InsertPlacedComponent,
  InsertWire
} from "@shared/schema";

export interface IStorage {
  // Components
  getAllComponents(): Promise<Component[]>;
  getComponent(id: number): Promise<Component | undefined>;
  createComponent(component: InsertComponent): Promise<Component>;
  updateComponent(id: number, component: Partial<InsertComponent>): Promise<Component>;
  deleteComponent(id: number): Promise<void>;

  // Projects
  getAllProjects(): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, project: Partial<InsertProject>): Promise<Project>;
  deleteProject(id: number): Promise<void>;

  // Placed Components
  getPlacedComponents(projectId: number): Promise<PlacedComponent[]>;
  createPlacedComponent(component: InsertPlacedComponent): Promise<PlacedComponent>;
  updateComponentPosition(id: number, x: number, y: number): Promise<PlacedComponent>;
  deletePlacedComponent(id: number): Promise<void>;

  // Wires
  getWires(projectId: number): Promise<Wire[]>;
  createWire(wire: InsertWire): Promise<Wire>;
  updateWire(id: number, wire: Partial<InsertWire>): Promise<Wire>;
  deleteWire(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private components: Map<number, Component> = new Map();
  private projects: Map<number, Project> = new Map();
  private placedComponents: Map<number, PlacedComponent> = new Map();
  private wires: Map<number, Wire> = new Map();
  private currentComponentId = 1;
  private currentProjectId = 1;
  private currentPlacedComponentId = 1;
  private currentWireId = 1;

  // Components
  async getAllComponents(): Promise<Component[]> {
    return Array.from(this.components.values());
  }

  async getComponent(id: number): Promise<Component | undefined> {
    return this.components.get(id);
  }

  async createComponent(insertComponent: InsertComponent): Promise<Component> {
    const id = this.currentComponentId++;
    const component: Component = { 
      ...insertComponent, 
      id,
      description: insertComponent.description || null,
      tags: insertComponent.tags || null,
      iconUrl: insertComponent.iconUrl || null,
      breadboardUrl: insertComponent.breadboardUrl || null,
      connectors: insertComponent.connectors || null,
      properties: insertComponent.properties || null
    };
    this.components.set(id, component);
    return component;
  }

  async updateComponent(id: number, updates: Partial<InsertComponent>): Promise<Component> {
    const existing = this.components.get(id);
    if (!existing) throw new Error('Component not found');
    
    const updated = { ...existing, ...updates };
    this.components.set(id, updated);
    return updated;
  }

  async deleteComponent(id: number): Promise<void> {
    this.components.delete(id);
  }

  // Projects
  async getAllProjects(): Promise<Project[]> {
    return Array.from(this.projects.values());
  }

  async getProject(id: number): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = this.currentProjectId++;
    const project: Project = { 
      ...insertProject, 
      id,
      description: insertProject.description || null,
      canvas: insertProject.canvas || null
    };
    this.projects.set(id, project);
    return project;
  }

  async updateProject(id: number, updates: Partial<InsertProject>): Promise<Project> {
    const existing = this.projects.get(id);
    if (!existing) throw new Error('Project not found');
    
    const updated = { ...existing, ...updates };
    this.projects.set(id, updated);
    return updated;
  }

  async deleteProject(id: number): Promise<void> {
    this.projects.delete(id);
  }

  // Placed Components
  async getPlacedComponents(projectId: number): Promise<PlacedComponent[]> {
    return Array.from(this.placedComponents.values()).filter(
      component => component.projectId === projectId
    );
  }

  async createPlacedComponent(insertComponent: InsertPlacedComponent): Promise<PlacedComponent> {
    const id = this.currentPlacedComponentId++;
    const component: PlacedComponent = { 
      ...insertComponent, 
      id,
      properties: insertComponent.properties || null,
      componentId: insertComponent.componentId || null,
      projectId: insertComponent.projectId || null,
      rotation: insertComponent.rotation || null
    };
    this.placedComponents.set(id, component);
    return component;
  }

  async updateComponentPosition(id: number, x: number, y: number): Promise<PlacedComponent> {
    const existing = this.placedComponents.get(id);
    if (!existing) throw new Error('Placed component not found');
    
    const updated = { ...existing, x, y };
    this.placedComponents.set(id, updated);
    return updated;
  }

  async deletePlacedComponent(id: number): Promise<void> {
    this.placedComponents.delete(id);
  }

  // Wires
  async getWires(projectId: number): Promise<Wire[]> {
    return Array.from(this.wires.values()).filter(
      wire => wire.projectId === projectId
    );
  }

  async createWire(insertWire: InsertWire): Promise<Wire> {
    const id = this.currentWireId++;
    const wire: Wire = { 
      ...insertWire, 
      id,
      color: insertWire.color || null,
      path: insertWire.path || null,
      projectId: insertWire.projectId || null,
      startComponentId: insertWire.startComponentId || null,
      endComponentId: insertWire.endComponentId || null
    };
    this.wires.set(id, wire);
    return wire;
  }

  async updateWire(id: number, updates: Partial<InsertWire>): Promise<Wire> {
    const existing = this.wires.get(id);
    if (!existing) throw new Error('Wire not found');
    
    const updated = { ...existing, ...updates };
    this.wires.set(id, updated);
    return updated;
  }

  async deleteWire(id: number): Promise<void> {
    this.wires.delete(id);
  }
}

export const storage = new MemStorage();
