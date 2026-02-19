export const DRAWIO_C4_CONTEXT_SYNTAX = `Use Draw.io XML format for C4 Context diagrams.
Generate a simplified XML structure that can be opened in draw.io:
<mxfile host="app.diagrams.net">
  <diagram name="C4 Context">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <!-- Person -->
        <mxCell id="user" value="User" style="shape=umlActor;verticalLabelPosition=bottom;" vertex="1" parent="1">
          <mxGeometry x="50" y="50" width="30" height="60" as="geometry"/>
        </mxCell>
        <!-- System -->
        <mxCell id="system" value="System Name" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="1">
          <mxGeometry x="200" y="50" width="120" height="60" as="geometry"/>
        </mxCell>
        <!-- Relationship -->
        <mxCell id="rel1" value="Uses" style="edgeStyle=orthogonalEdgeStyle;rounded=0;" edge="1" parent="1" source="user" target="system">
          <mxGeometry relative="1" as="geometry"/>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

export const DRAWIO_C4_CONTEXT_EXAMPLE = `<mxfile host="app.diagrams.net">
  <diagram name="C4 Context">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <mxCell id="user" value="User" style="shape=umlActor;verticalLabelPosition=bottom;" vertex="1" parent="1">
          <mxGeometry x="50" y="50" width="30" height="60" as="geometry"/>
        </mxCell>
        <mxCell id="system" value="System Name" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="1">
          <mxGeometry x="200" y="50" width="120" height="60" as="geometry"/>
        </mxCell>
        <mxCell id="rel1" value="Uses" style="edgeStyle=orthogonalEdgeStyle;rounded=0;" edge="1" parent="1" source="user" target="system">
          <mxGeometry relative="1" as="geometry"/>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

export const DRAWIO_C4_CONTAINER_SYNTAX = `Use Draw.io XML format for C4 Container diagrams:
<mxfile host="app.diagrams.net">
  <diagram name="C4 Container">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <!-- Container boundary -->
        <mxCell id="boundary" value="System Boundary" style="swimlane;" vertex="1" parent="1">
          <mxGeometry x="100" y="100" width="400" height="200" as="geometry"/>
        </mxCell>
        <!-- Containers inside boundary -->
        <mxCell id="app" value="Application\\nTechnology" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="boundary">
          <mxGeometry x="50" y="50" width="120" height="60" as="geometry"/>
        </mxCell>
        <mxCell id="db" value="Database\\nPostgreSQL" style="shape=cylinder3;" vertex="1" parent="boundary">
          <mxGeometry x="250" y="50" width="100" height="80" as="geometry"/>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

export const DRAWIO_C4_CONTAINER_EXAMPLE = DRAWIO_C4_CONTAINER_SYNTAX;

export const DRAWIO_C4_COMPONENT_SYNTAX = `Use Draw.io XML format for C4 Component diagrams:
<mxfile host="app.diagrams.net">
  <diagram name="C4 Component">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <!-- Components -->
        <mxCell id="comp1" value="Component 1\\nTechnology" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="1">
          <mxGeometry x="50" y="50" width="120" height="60" as="geometry"/>
        </mxCell>
        <mxCell id="comp2" value="Component 2\\nTechnology" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="1">
          <mxGeometry x="250" y="50" width="120" height="60" as="geometry"/>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

export const DRAWIO_C4_COMPONENT_EXAMPLE = DRAWIO_C4_COMPONENT_SYNTAX;

export const DRAWIO_C4_CODE_SYNTAX = `Use Draw.io XML format for code-level class diagrams:
<mxfile host="app.diagrams.net">
  <diagram name="Class Diagram">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <!-- Class -->
        <mxCell id="class1" value="ClassName\\n+ property: type\\n+ method(): returnType" style="swimlane;fontStyle=1;align=center;" vertex="1" parent="1">
          <mxGeometry x="50" y="50" width="160" height="100" as="geometry"/>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

export const DRAWIO_C4_CODE_EXAMPLE = DRAWIO_C4_CODE_SYNTAX;

export const DRAWIO_CLASS_SYNTAX = `Use Draw.io XML format for class diagrams:
<mxfile host="app.diagrams.net">
  <diagram name="Class Diagram">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <!-- Class with properties and methods -->
        <mxCell id="class1" value="ClassName" style="swimlane;fontStyle=1;align=center;childLayout=stackLayout;" vertex="1" parent="1">
          <mxGeometry x="50" y="50" width="160" height="140" as="geometry"/>
        </mxCell>
        <mxCell id="props" value="- privateField: type\\n+ publicField: type" style="text;align=left;" vertex="1" parent="class1">
          <mxGeometry y="30" width="160" height="50" as="geometry"/>
        </mxCell>
        <mxCell id="methods" value="+ publicMethod(): returnType" style="text;align=left;" vertex="1" parent="class1">
          <mxGeometry y="80" width="160" height="60" as="geometry"/>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

export const DRAWIO_CLASS_EXAMPLE = DRAWIO_CLASS_SYNTAX;

export const DRAWIO_BLOCK_SYNTAX = `Use Draw.io XML format for block diagrams:
<mxfile host="app.diagrams.net">
  <diagram name="Block Diagram">
    <mxGraphModel>
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        <!-- Application Layer -->
        <mxCell id="api" value="API Gateway\\nExpress.js" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="1">
          <mxGeometry x="100" y="50" width="120" height="60" as="geometry"/>
        </mxCell>
        <!-- Data Layer -->
        <mxCell id="db" value="Database\\nPostgreSQL" style="shape=cylinder3;" vertex="1" parent="1">
          <mxGeometry x="300" y="50" width="100" height="80" as="geometry"/>
        </mxCell>
        <!-- Connection -->
        <mxCell id="conn" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=0;" edge="1" parent="1" source="api" target="db">
          <mxGeometry relative="1" as="geometry"/>
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;

export const DRAWIO_BLOCK_EXAMPLE = DRAWIO_BLOCK_SYNTAX;
