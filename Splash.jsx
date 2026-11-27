import react, { useEffect } from "react";
import logo from "../assets/images/logo.png";
import { useNavigate } from "react-router-dom";
import "./../styles/Splash.css";
function Splash (){
    const navigate =useNavigate();

    useEffect(() =>
    {
        const timer =setTimeout(() => {
            navigate("/Welcome");
        },8000);
        return () => clearTimeout(timer);
    }, [navigate]);

    
    return(
        <div className="splash-container">
            <img src={logo} alt="smart Care Logo"  className="logo"/>
            <h1 className="title">Smart-Care</h1>
            <p className="subtitle"> Your Intelligent HealthCare Companion</p>
            <div className="ecg-container">
                 <div className="ecg-line"></div>
                 <p className="ecg-text">Initializing Smart-Care AI ...</p>
            </div>
            
        </div>
    );
}
export default Splash;