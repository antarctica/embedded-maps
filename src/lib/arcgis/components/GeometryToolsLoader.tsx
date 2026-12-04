import * as projectOperator from '@arcgis/core/geometry/operators/projectOperator.js';
import * as shapePreservingProjectOperator from '@arcgis/core/geometry/operators/shapePreservingProjectOperator.js';
import * as React from 'react';

export default function GeometryToolsLoader({ children }: React.PropsWithChildren) {
  const [isLoaded, setIsLoaded] = React.useState(false);

  React.useEffect(() => {
    void Promise.all([
      projectOperator.projectLoad(),
      shapePreservingProjectOperator.shapePreservingProjectLoad(),
    ]).then(() => {
      setIsLoaded(true);
    });
  }, []);

  if (!isLoaded) {
    return null;
  }

  return <>{children}</>;
}
