import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { parseStringPromise } from 'xml2js';

const execAsync = promisify(exec);

export interface FritzingComponent {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  iconUrl: string;
  breadboardUrl: string;
  connectors: Array<{
    id: string;
    name: string;
    description?: string;
    type: string;
    svgId?: string;
    x: number;
    y: number;
    svgWidth?: number;
    svgHeight?: number;
  }>;
  properties: Record<string, any>;
}

class FritzingService {
  private repoPath = './fritzing-parts';
  private baseUrl = 'https://raw.githubusercontent.com/fritzing/fritzing-parts/develop';
  
  async ensureRepository(): Promise<void> {
    try {
      await fs.access(this.repoPath);
      console.log('Fritzing repository already exists');
    } catch {
      console.log('Cloning Fritzing repository...');
      await execAsync('git clone https://github.com/fritzing/fritzing-parts.git');
    }
  }

  async loadComponents(): Promise<FritzingComponent[]> {
    await this.ensureRepository();
    
    const components: FritzingComponent[] = [];
    
    // Load from all three repositories: core, contrib, user
    const repositories = ['core', 'contrib', 'user'];
    
    for (const repo of repositories) {
      const repoPath = path.join(this.repoPath, repo);
      try {
        const fzpFiles = await this.findFzpFiles(repoPath);
        
        // Load all components without limiting to 150
        for (const fzpFile of fzpFiles) {
          try {
            const component = await this.parseFzpFile(fzpFile, repo);
            if (component) {
              // Update component with actual connector positions from SVG
              const updatedComponent = await this.updateComponentWithConnectorPositions(component);
              components.push(updatedComponent);
            }
          } catch (error) {
            console.error(`Error parsing ${fzpFile}:`, error);
          }
        }
      } catch (error) {
        console.error(`Error loading from ${repo} repository:`, error);
      }
    }
    
    return components;
  }

  private async findFzpFiles(directory: string): Promise<string[]> {
    const files: string[] = [];
    
    try {
      const items = await fs.readdir(directory);
      
      for (const item of items) {
        const fullPath = path.join(directory, item);
        const stat = await fs.stat(fullPath);
        
        if (stat.isDirectory()) {
          const subFiles = await this.findFzpFiles(fullPath);
          files.push(...subFiles);
        } else if (item.endsWith('.fzp')) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      console.error(`Error reading directory ${directory}:`, error);
    }
    
    return files;
  }

  private async parseFzpFile(filePath: string, repository: string = 'core'): Promise<FritzingComponent | null> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const parsed = await parseStringPromise(content);
      
      const module = parsed.module;
      if (!module) return null;

      const title = module.title?.[0] || path.basename(filePath, '.fzp');
      const description = module.description?.[0] || '';
      const category = this.extractCategory(filePath);
      const tags = module.tags?.[0]?.tag?.map((t: any) => t._) || [];
      
      // Extract component ID from filename
      const componentId = path.basename(filePath, '.fzp');
      
      // Extract actual SVG paths and dimensions from the .fzp file
      const views = module.views?.[0];
      let iconUrl = `${this.baseUrl}/svg/${repository}/icon/${componentId}.svg`;
      let breadboardUrl = `${this.baseUrl}/svg/${repository}/breadboard/${componentId}.svg`;
      let svgWidth = 72; // Default Fritzing width
      let svgHeight = 93.6; // Default Fritzing height
      
      // Parse actual image paths from views
      if (views) {
        if (views.iconView?.[0]?.layers?.[0]?.$.image) {
          const imagePath = views.iconView[0].layers[0].$.image;
          iconUrl = `${this.baseUrl}/svg/${repository}/${imagePath}`;
        }
        if (views.breadboardView?.[0]?.layers?.[0]?.$.image) {
          const imagePath = views.breadboardView[0].layers[0].$.image;
          breadboardUrl = `${this.baseUrl}/svg/${repository}/${imagePath}`;
        }
      }
      
      // Parse connectors
      const connectors = this.parseConnectors(module.connectors?.[0]);
      
      // Parse properties
      const properties = this.parseProperties(module.properties?.[0]);

      return {
        id: componentId,
        title,
        description,
        category,
        tags,
        iconUrl,
        breadboardUrl,
        connectors,
        properties
      };
    } catch (error) {
      console.error(`Error parsing ${filePath}:`, error);
      return null;
    }
  }

  private extractCategory(filePath: string): string {
    const pathParts = filePath.split(path.sep);
    const filename = path.basename(filePath, '.fzp').toLowerCase();
    
    // Match Fritzing-style categories based on component names
    if (filename.includes('resistor') || filename.includes('capacitor') || filename.includes('inductor')) {
      return 'Basic';
    } else if (filename.includes('led') || filename.includes('diode') || filename.includes('transistor')) {
      return 'Semiconductors';
    } else if (filename.includes('arduino') || filename.includes('raspberry') || filename.includes('microcontroller')) {
      return 'Microcontrollers';
    } else if (filename.includes('sensor') || filename.includes('accelerometer') || filename.includes('gyro')) {
      return 'Sensors';
    } else if (filename.includes('motor') || filename.includes('servo') || filename.includes('actuator')) {
      return 'Actuators';
    } else if (filename.includes('switch') || filename.includes('button') || filename.includes('potentiometer')) {
      return 'Input';
    } else if (filename.includes('speaker') || filename.includes('display') || filename.includes('lcd')) {
      return 'Output';
    } else if (filename.includes('connector') || filename.includes('header') || filename.includes('pin')) {
      return 'Connectors';
    } else if (filename.includes('power') || filename.includes('battery') || filename.includes('regulator')) {
      return 'Power';
    } else {
      // Use directory-based categorization as fallback
      const coreIndex = pathParts.findIndex(part => part === 'core' || part === 'contrib' || part === 'user');
      if (coreIndex >= 0 && coreIndex < pathParts.length - 1) {
        return pathParts[coreIndex + 1];
      }
    }
    
    return 'Miscellaneous';
  }

  private parseConnectors(connectorsData: any): Array<{
    id: string;
    name: string;
    description?: string;
    type: string;
    svgId?: string;
    x: number;
    y: number;
  }> {
    if (!connectorsData?.connector) return [];
    
    const connectors = Array.isArray(connectorsData.connector) 
      ? connectorsData.connector 
      : [connectorsData.connector];
    
    return connectors.map((conn: any) => {
      // Extract SVG ID from breadboard view if available
      let svgId = '';
      if (conn.views?.[0]?.breadboardView?.[0]?.p?.[0]?.$?.svgId) {
        svgId = conn.views[0].breadboardView[0].p[0].$.svgId;
      }
      
      return {
        id: conn.$.id || '',
        name: conn.$.name || '',
        description: conn.description?.[0] || '',
        type: conn.$.type || 'unknown',
        svgId,
        x: 0, // Will be parsed from SVG later
        y: 0  // Will be parsed from SVG later
      };
    });
  }

  private parseProperties(propertiesData: any): Record<string, any> {
    if (!propertiesData?.property) return {};
    
    const properties = Array.isArray(propertiesData.property)
      ? propertiesData.property
      : [propertiesData.property];
    
    const result: Record<string, any> = {};
    
    properties.forEach((prop: any) => {
      if (prop.$ && prop.$.name) {
        result[prop.$.name] = prop.$.value || prop._ || '';
      }
    });
    
    return result;
  }

  async getComponentSvg(componentId: string, type: 'icon' | 'breadboard'): Promise<string | null> {
    await this.ensureRepository();
    
    // Fritzing naming conventions - try multiple variations
    const possibleFilenames = [
      `${componentId}.svg`,
      `${componentId}_${type}.svg`,
      `${componentId}_breadboard.svg`, // Icon view often uses breadboard SVG
    ];
    
    const svgDirectory = path.join(this.repoPath, 'svg', 'core', type);
    
    // Try each possible filename first
    for (const filename of possibleFilenames) {
      try {
        const svgPath = path.join(svgDirectory, filename);
        const svgContent = await fs.readFile(svgPath, 'utf-8');
        return svgContent;
      } catch (error) {
        // Continue to next filename
      }
    }
    
    // If exact matches fail, search for any file matching the component ID
    try {
      const files = await fs.readdir(svgDirectory);
      
      const matchingFile = files.find(file => {
        const fileBase = file.replace('.svg', '').replace('_breadboard', '').replace('_icon', '').toLowerCase();
        const componentLower = componentId.toLowerCase();
        return fileBase === componentLower || 
               fileBase.includes(componentLower) || 
               componentLower.includes(fileBase);
      });
      
      if (matchingFile) {
        const matchingPath = path.join(svgDirectory, matchingFile);
        const svgContent = await fs.readFile(matchingPath, 'utf-8');
        return svgContent;
      }
    } catch (searchError) {
      console.error(`Error searching for SVG ${componentId}:`, searchError);
    }
    
    // For icon view, try using breadboard SVG as fallback
    if (type === 'icon') {
      try {
        const breadboardSvg = await this.getComponentSvg(componentId, 'breadboard');
        if (breadboardSvg) {
          return breadboardSvg;
        }
      } catch (error) {
        console.error(`Error getting breadboard SVG for icon fallback:`, error);
      }
    }
    
    return null;
  }

  async parseConnectorPositions(componentId: string, svgContent: string): Promise<Array<{
    id: string;
    x: number;
    y: number;
  }>> {
    try {
      const parsed = await parseStringPromise(svgContent);
      const connectors: Array<{ id: string; x: number; y: number }> = [];
      
      // Recursively search for connector elements in the SVG
      const findConnectors = (element: any, parentTransform = { x: 0, y: 0 }) => {
        if (element.$ && element.$.id) {
          const id = element.$.id;
          
          // Look for connector IDs that match FZP connector svgIds (like 'connector6pin', 'connector7pin')
          if (id.includes('connector') && (id.includes('pin') || id.includes('pad'))) {
            let x = 0, y = 0;
            
            // Extract position from various possible attributes
            if (element.$.cx && element.$.cy) {
              x = parseFloat(element.$.cx) || 0;
              y = parseFloat(element.$.cy) || 0;
            } else if (element.$.x && element.$.y) {
              x = parseFloat(element.$.x) || 0;
              y = parseFloat(element.$.y) || 0;
            } else if (element.$.x1 && element.$.y1) {
              // For lines, use start point
              x = parseFloat(element.$.x1) || 0;
              y = parseFloat(element.$.y1) || 0;
            } else if (element.$.d) {
              // For paths, parse the first M (moveTo) command
              const pathMatch = element.$.d.match(/M\s*([\d.-]+)\s*,?\s*([\d.-]+)/);
              if (pathMatch) {
                x = parseFloat(pathMatch[1]) || 0;
                y = parseFloat(pathMatch[2]) || 0;
              }
            }
            
            // Apply parent transform if present
            x += parentTransform.x;
            y += parentTransform.y;
            
            // Extract connector base ID (remove 'pin' or 'pad' suffix)
            const baseId = id.replace(/pin$|pad$/, '');
            connectors.push({ id: baseId, x, y });
          }
        }
        
        // Parse transform from current element
        let currentTransform = { ...parentTransform };
        if (element.$ && element.$.transform) {
          const translateMatch = element.$.transform.match(/translate\(\s*([\d.-]+)\s*,\s*([\d.-]+)\s*\)/);
          if (translateMatch) {
            currentTransform.x += parseFloat(translateMatch[1]) || 0;
            currentTransform.y += parseFloat(translateMatch[2]) || 0;
          }
        }
        
        // Recursively search in child elements with updated transform
        const searchInChildren = (children: any) => {
          if (children) {
            (Array.isArray(children) ? children : [children]).forEach((child: any) => 
              findConnectors(child, currentTransform)
            );
          }
        };
        
        searchInChildren(element.g);
        searchInChildren(element.circle);
        searchInChildren(element.rect);
        searchInChildren(element.path);
        searchInChildren(element.line);
        searchInChildren(element.ellipse);
        searchInChildren(element.polygon);
        searchInChildren(element.polyline);
      };
      
      if (parsed.svg) {
        findConnectors(parsed.svg);
      }
      
      return connectors;
    } catch (error) {
      console.error(`Error parsing SVG for ${componentId}:`, error);
      return [];
    }
  }

  async getSvgDimensions(svgContent: string): Promise<{width: number, height: number}> {
    try {
      const parsed = await parseStringPromise(svgContent);
      const svg = parsed.svg;
      
      if (svg && svg.$) {
        // Try to get dimensions from viewBox first
        if (svg.$.viewBox) {
          const viewBox = svg.$.viewBox.split(' ').map(Number);
          if (viewBox.length === 4) {
            return { width: viewBox[2], height: viewBox[3] };
          }
        }
        
        // Fall back to width/height attributes
        if (svg.$.width && svg.$.height) {
          // Parse width/height which might have units like "1in"
          const widthMatch = svg.$.width.match(/([\d.]+)/);
          const heightMatch = svg.$.height.match(/([\d.]+)/);
          
          if (widthMatch && heightMatch) {
            // Assume 72 DPI for inch units (Fritzing standard)
            const width = parseFloat(widthMatch[1]) * (svg.$.width.includes('in') ? 72 : 1);
            const height = parseFloat(heightMatch[1]) * (svg.$.height.includes('in') ? 72 : 1);
            return { width, height };
          }
        }
      }
    } catch (error) {
      console.error('Error parsing SVG dimensions:', error);
    }
    
    // Default Fritzing dimensions
    return { width: 72, height: 93.6 };
  }

  async updateComponentWithConnectorPositions(component: FritzingComponent): Promise<FritzingComponent> {
    try {
      const svgContent = await this.getComponentSvg(component.id, 'breadboard');
      if (svgContent) {
        const svgConnectors = await this.parseConnectorPositions(component.id, svgContent);
        const dimensions = await this.getSvgDimensions(svgContent);
        
        // Update component connectors with actual positions from SVG
        const updatedConnectors = component.connectors.map(connector => {
          // First try to match by exact svgId from .fzp file
          let svgConnector = svgConnectors.find(sc => 
            connector.svgId && sc.id === connector.svgId
          );
          
          // Fallback: try to match by connector ID or partial match
          if (!svgConnector) {
            svgConnector = svgConnectors.find(sc => 
              sc.id === connector.id || 
              sc.id.includes(connector.id) || 
              connector.id.includes(sc.id)
            );
          }
          
          if (svgConnector) {
            return { 
              ...connector, 
              x: svgConnector.x, 
              y: svgConnector.y,
              svgWidth: dimensions.width,
              svgHeight: dimensions.height
            };
          }
          
          return {
            ...connector,
            svgWidth: dimensions.width,
            svgHeight: dimensions.height
          };
        });
        
        return { ...component, connectors: updatedConnectors };
      }
    } catch (error) {
      console.error(`Error updating connector positions for ${component.id}:`, error);
    }
    
    return component;
  }
}

export const fritzingService = new FritzingService();
