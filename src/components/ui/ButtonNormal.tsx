import { useState } from "react";
import clsx from "clsx";

//Propiedades de los botones
type ButtonProps = {
    defaultText?: string; 
};
//Función botón/componente
export function ButtonNormal({defaultText}: ButtonProps) {
    //Constantes para el estado del boton
    const [clicked, setClicked] = useState(false);
    const text = defaultText;
    const handleClick = () => {
        setClicked(true);
    };

    return (
        <button
            onClick={handleClick}
            className={clsx(
                "btn-primary py-3 px-4 text-sm",
                clicked
                    ? "hover:cursor-default opacity-80"
                    : "hover:cursor-pointer"
            )}
        >
            {text}
        </button>
    );
}