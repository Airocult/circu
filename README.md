# Circuit Builder - Fritzing Replica

A comprehensive web-based circuit builder application that replicates the functionality of Fritzing with advanced features for electronic circuit design and prototyping.

## 🌟 Features

### Core Functionality
- **Complete Fritzing Integration**: Loads components from official Fritzing repositories (Core, Contrib, User)
- **Drag-and-Drop Interface**: Intuitive component placement on breadboard canvas
- **Pin-to-Pin Wiring**: Precise connector-based wiring with automatic routing
- **Component Manipulation**: Rotate and delete components with visual feedback
- **Wire Management**: Color selection, routing with bend points, and persistence during component movement

### Advanced Features
- **Frame Selection Tool**: Select and export specific areas as PNG images
- **Zoom Controls**: Smooth zoom in/out functionality (50%-200%)
- **Real-Time Search**: Filter components by name, description, or tags
- **Category Organization**: Fritzing-style component categorization
- **SVG Rendering**: Authentic component visuals using actual Fritzing SVG files
- **Responsive Design**: Modern UI with proper theming support

### Technical Highlights
- **Authentic Data**: Direct integration with Fritzing parts repository
- **Dynamic Pin Positioning**: Accurate connector positions parsed from SVG files
- **Wire Persistence**: Wires move with components maintaining connections
- **Component Rotation**: CSS transform-based rotation with proper pin alignment
- **Export Functionality**: Canvas area selection and PNG export

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** - [Download here](https://nodejs.org/)
- **Git** - [Download here](https://git-scm.com/)

### Installation & Running

#### Linux/macOS
```bash
# Make the script executable
chmod +x start.sh

# Run the application
./start.sh
```

#### Windows
```cmd
# Double-click start.bat or run from command prompt
start.bat
```

#### Manual Installation
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The application will be available at **http://localhost:5000**

## 📁 Project Structure

```
circuit-builder/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── pages/          # Application pages
│   │   ├── lib/            # Utility libraries
│   │   └── hooks/          # React hooks
├── server/                 # Backend Express application
│   ├── services/           # Business logic services
│   └── routes.ts           # API endpoints
├── shared/                 # Shared TypeScript schemas
├── fritzing-parts/         # Cloned Fritzing repository (auto-created)
├── start.sh               # Linux/macOS start script
├── start.bat              # Windows start script
└── README.md              # This file
```

## 🛠 Architecture

### Frontend Stack
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **shadcn/ui** component library
- **TanStack Query** for state management
- **Wouter** for routing
- **Vite** for development and building

### Backend Stack
- **Node.js** with Express
- **TypeScript** for type safety
- **PostgreSQL** with Drizzle ORM
- **Neon Database** for serverless hosting
- **XML parsing** for Fritzing component files

### Key Features Implementation

#### Component Loading
```typescript
// Loads from all three Fritzing repositories
const repositories = ['core', 'contrib', 'user'];
for (const repo of repositories) {
  const components = await this.loadComponentsFromRepo(repo);
  // Parse .fzp files and extract SVG paths
}
```

#### Pin-to-Pin Wiring
```typescript
// Accurate pin positioning using SVG dimensions
const scaleX = 64 / svgNaturalWidth;
const scaleY = 64 / svgNaturalHeight;
const pinX = (connector.x || 0) * scaleX;
const pinY = (connector.y || 0) * scaleY;
```

#### Wire Persistence
```typescript
// Wires move with components
wires: canvasState.wires.map(wire => {
  if (wire.startComponent === componentId) {
    return {
      ...wire,
      path: wire.path.map((point, index) => 
        index === 0 ? { x: point.x + deltaX, y: point.y + deltaY } : point
      )
    };
  }
  return wire;
})
```

## 🎮 Usage Guide

### Loading Components
1. Click "Load Fritzing Components" to fetch from official repositories
2. Components are automatically categorized (Basic, Semiconductors, Microcontrollers, etc.)
3. Use the search bar to filter components by name or description

### Circuit Building
1. **Add Components**: Drag components from the library to the canvas
2. **Connect Wires**: Click pins to start wiring, click again to complete connections
3. **Add Bend Points**: Click canvas while drawing wires to create 90-degree bends
4. **Component Operations**:
   - **Rotate**: Select component, click rotate button (90° increments)
   - **Delete**: Select component, click delete button
   - **Move**: Drag components (wires follow automatically)

### Wire Management
1. **Color Selection**: Choose wire color before drawing
2. **Change Wire Color**: Select existing wire, use color picker
3. **Cancel Wiring**: Right-click or press Escape while drawing

### Export Features
1. **Frame Selection**: Click frame button, drag to select area
2. **PNG Export**: After selecting frame, click download to export as image
3. **Zoom Controls**: Use +/- buttons or toolbar controls (50%-200%)

## 🔧 Development

### Running Tests
```bash
npm run test
```

### Building for Production
```bash
npm run build
```

### Adding New Features
1. **Components**: Add to `client/src/components/`
2. **API Endpoints**: Add to `server/routes.ts`
3. **Database Schema**: Update `shared/schema.ts`

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `NODE_ENV`: Environment (development/production)

## 📊 Database Schema

### Components Table
- Component metadata from Fritzing .fzp files
- SVG paths and connector information
- Categories and tags for filtering

### Projects Table
- Saved circuit projects
- Canvas state serialization
- User-specific project management

### Wires Table
- Wire connections between components
- Path information for routing
- Color and style properties

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 API Documentation

### Component Endpoints
- `GET /api/components` - List all components
- `POST /api/components/load` - Load from Fritzing repositories
- `GET /api/components/:id/svg/:type` - Get component SVG (icon/breadboard)

### Project Endpoints
- `GET /api/projects` - List user projects
- `POST /api/projects` - Create new project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

## 🐛 Known Issues

1. **SVG Loading**: Some components may show "SVG not found" due to Fritzing naming variations
2. **Performance**: Large component libraries may affect initial loading time
3. **Browser Compatibility**: Tested on Chrome/Firefox/Safari, IE not supported

## 🗺 Roadmap

- [ ] Schematic view implementation
- [ ] PCB layout view
- [ ] Component custom properties editor
- [ ] Project collaboration features
- [ ] Advanced wire routing algorithms
- [ ] Component library management
- [ ] Export to Fritzing format

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Fritzing Team** for the component library and inspiration
- **React Team** for the excellent framework
- **Tailwind CSS** for the utility-first CSS framework
- **shadcn/ui** for the beautiful component library

## 📞 Support

For questions, issues, or contributions:
- Open an issue on GitHub
- Check the documentation
- Review existing issues for similar problems

---

**Built with ❤️ for the electronics community**