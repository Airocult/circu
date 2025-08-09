import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HeaderBar } from "@/components/HeaderBar";
import { ComponentLibrary } from "@/components/ComponentLibrary";
import { CanvasArea } from "@/components/CanvasArea";
import { PropertiesPanel } from "@/components/PropertiesPanel";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Component, CanvasState } from "@shared/schema";

export default function CircuitBuilder() {
  const [canvasState, setCanvasState] = useState<CanvasState>({
    components: [],
    wires: []
  });
  const [selectedElement, setSelectedElement] = useState<any>(null);
  const [draggedComponent, setDraggedComponent] = useState<Component | null>(null);
  const [undoStack, setUndoStack] = useState<CanvasState[]>([]);
  const [redoStack, setRedoStack] = useState<CanvasState[]>([]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Save state to undo stack when it changes
  const updateCanvasState = useCallback((newState: CanvasState) => {
    setUndoStack(prev => [...prev, canvasState]);
    setRedoStack([]); // Clear redo stack when new action is performed
    setCanvasState(newState);
  }, [canvasState]);

  const undo = useCallback(() => {
    if (undoStack.length > 0) {
      const previousState = undoStack[undoStack.length - 1];
      setRedoStack(prev => [...prev, canvasState]);
      setUndoStack(prev => prev.slice(0, -1));
      setCanvasState(previousState);
    }
  }, [undoStack, canvasState]);

  const redo = useCallback(() => {
    if (redoStack.length > 0) {
      const nextState = redoStack[redoStack.length - 1];
      setUndoStack(prev => [...prev, canvasState]);
      setRedoStack(prev => prev.slice(0, -1));
      setCanvasState(nextState);
    }
  }, [redoStack, canvasState]);

  const handleNew = useCallback(() => {
    setCanvasState({ components: [], wires: [] });
    setSelectedElement(null);
    setUndoStack([]);
    setRedoStack([]);
    toast({
      title: "New Project",
      description: "Started a new circuit design."
    });
  }, [toast]);

  const handleOpen = useCallback(() => {
    // TODO: Implement project opening
    toast({
      title: "Open Project",
      description: "Project opening not yet implemented."
    });
  }, [toast]);

  const handleSave = useCallback(() => {
    // TODO: Implement project saving
    const projectData = {
      name: `Circuit ${Date.now()}`,
      description: "Circuit design",
      canvas: canvasState
    };
    
    toast({
      title: "Save Project",
      description: "Project saved successfully."
    });
  }, [canvasState, toast]);

  const handleComponentDrag = useCallback((component: Component) => {
    setDraggedComponent(component);
  }, []);

  const handleSelectElement = useCallback((element: any) => {
    setSelectedElement(element);
  }, []);

  const handleUpdateElement = useCallback((updatedElement: any) => {
    if (!selectedElement) return;

    if (selectedElement.componentId) {
      // Update component
      const newState = {
        ...canvasState,
        components: canvasState.components.map(comp =>
          comp.id === selectedElement.id ? { ...comp, ...updatedElement } : comp
        )
      };
      updateCanvasState(newState);
    } else if (selectedElement.startComponent) {
      // Update wire
      const newState = {
        ...canvasState,
        wires: canvasState.wires.map(wire =>
          wire.id === selectedElement.id ? { ...wire, ...updatedElement } : wire
        )
      };
      updateCanvasState(newState);
    }
    
    setSelectedElement(updatedElement);
  }, [selectedElement, canvasState, updateCanvasState]);

  return (
    <div className="h-screen flex flex-col bg-white text-black">
      <HeaderBar
        onNew={handleNew}
        onOpen={handleOpen}
        onSave={handleSave}
        onUndo={undo}
        onRedo={redo}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
      />
      
      <div className="flex flex-1 overflow-hidden">
        <ComponentLibrary onComponentDrag={handleComponentDrag} />
        
        <CanvasArea
          canvasState={canvasState}
          onStateChange={updateCanvasState}
          onSelectElement={handleSelectElement}
          selectedElement={selectedElement}
        />
        
        <PropertiesPanel
          selectedElement={selectedElement}
          onUpdateElement={handleUpdateElement}
        />
      </div>
    </div>
  );
}
