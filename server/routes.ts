import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { fritzingService } from "./services/fritzing";
import { insertComponentSchema, insertProjectSchema, insertPlacedComponentSchema, insertWireSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Get all components
  app.get("/api/components", async (req, res) => {
    try {
      const components = await storage.getAllComponents();
      res.json(components);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch components" });
    }
  });

  // Load components from Fritzing repository
  app.post("/api/components/load", async (req, res) => {
    try {
      console.log("Loading components from Fritzing repository...");
      const fritzingComponents = await fritzingService.loadComponents();
      
      for (const component of fritzingComponents) {
        await storage.createComponent({
          fritzingId: component.id,
          title: component.title,
          description: component.description,
          category: component.category,
          tags: component.tags,
          iconUrl: component.iconUrl,
          breadboardUrl: component.breadboardUrl,
          connectors: component.connectors,
          properties: component.properties
        });
      }
      
      res.json({ loaded: fritzingComponents.length });
    } catch (error) {
      console.error("Error loading components:", error);
      res.status(500).json({ message: "Failed to load components from repository" });
    }
  });

  // Get component SVG
  app.get("/api/components/:id/svg/:type", async (req, res) => {
    try {
      const { id, type } = req.params;
      
      if (type !== 'icon' && type !== 'breadboard') {
        return res.status(400).json({ message: "Invalid SVG type" });
      }
      
      // First try to find component by database ID or fritzingId
      let componentId = id;
      const component = await storage.getComponent(parseInt(id)) || 
                       (await storage.getAllComponents()).find(c => c.fritzingId === id);
      
      if (component) {
        componentId = component.fritzingId || component.id?.toString() || id;
      }
      
      const svg = await fritzingService.getComponentSvg(componentId, type as 'icon' | 'breadboard');
      
      if (!svg) {
        return res.status(404).json({ message: "SVG not found" });
      }
      
      res.setHeader('Content-Type', 'image/svg+xml');
      res.send(svg);
    } catch (error) {
      console.error("SVG fetch error:", error);
      res.status(500).json({ message: "Failed to fetch SVG" });
    }
  });

  // Project management
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getAllProjects();
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const projectData = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(projectData);
      res.json(project);
    } catch (error) {
      res.status(400).json({ message: "Invalid project data" });
    }
  });

  app.get("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.getProject(parseInt(req.params.id));
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  app.put("/api/projects/:id", async (req, res) => {
    try {
      const projectData = insertProjectSchema.parse(req.body);
      const project = await storage.updateProject(parseInt(req.params.id), projectData);
      res.json(project);
    } catch (error) {
      res.status(400).json({ message: "Invalid project data" });
    }
  });

  // Placed components
  app.post("/api/projects/:projectId/components", async (req, res) => {
    try {
      const componentData = insertPlacedComponentSchema.parse({
        ...req.body,
        projectId: parseInt(req.params.projectId)
      });
      const component = await storage.createPlacedComponent(componentData);
      res.json(component);
    } catch (error) {
      res.status(400).json({ message: "Invalid component data" });
    }
  });

  app.get("/api/projects/:projectId/components", async (req, res) => {
    try {
      const components = await storage.getPlacedComponents(parseInt(req.params.projectId));
      res.json(components);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch placed components" });
    }
  });

  app.put("/api/components/:id/position", async (req, res) => {
    try {
      const { x, y } = req.body;
      const component = await storage.updateComponentPosition(parseInt(req.params.id), x, y);
      res.json(component);
    } catch (error) {
      res.status(400).json({ message: "Invalid position data" });
    }
  });

  app.delete("/api/components/:id", async (req, res) => {
    try {
      await storage.deletePlacedComponent(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete component" });
    }
  });

  // Wire management
  app.post("/api/projects/:projectId/wires", async (req, res) => {
    try {
      const wireData = insertWireSchema.parse({
        ...req.body,
        projectId: parseInt(req.params.projectId)
      });
      const wire = await storage.createWire(wireData);
      res.json(wire);
    } catch (error) {
      res.status(400).json({ message: "Invalid wire data" });
    }
  });

  app.get("/api/projects/:projectId/wires", async (req, res) => {
    try {
      const wires = await storage.getWires(parseInt(req.params.projectId));
      res.json(wires);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch wires" });
    }
  });

  app.put("/api/wires/:id", async (req, res) => {
    try {
      const wire = await storage.updateWire(parseInt(req.params.id), req.body);
      res.json(wire);
    } catch (error) {
      res.status(400).json({ message: "Invalid wire data" });
    }
  });

  app.delete("/api/wires/:id", async (req, res) => {
    try {
      await storage.deleteWire(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete wire" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
